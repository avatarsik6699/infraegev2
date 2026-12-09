import { spawnSync } from "node:child_process";
import path from "node:path";
import { isValidElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { lessonPublications, lessonSubtopics } from "~/entities/lesson";
import { textSearchLesson } from "~/entities/lesson/content/text-search.lesson";
import { lessonMedia } from "~/entities/lesson/content/text-search.media";
import { topicCatalog } from "~/entities/topic-catalog";
import { publicPaths } from "~/pages/site-discovery/public-paths";
import { CodeBlock } from "~/shared/components/code-block";
import { CodeRunner } from "~/shared/components/learning-content";
import { Typography } from "~/shared/components/typography";
import {
  findLessonByRouteSlug,
  renderAuthoredLessonContent,
} from "./lesson-content-test-utils";

vi.mock("~/shared/components/action-link", () => ({
  ActionLink: ({ children }: { children: React.ReactNode }) => (
    <span>{children}</span>
  ),
}));

const lesson = textSearchLesson;
const authoredContent = [
  ...lesson.theory.map(({ explanation }) => explanation),
  ...(lesson.finalSections ?? []).map(({ explanation }) => explanation),
  lesson.result,
];

type Piece =
  | { kind: "code"; language: string; code: string; output?: string }
  | { kind: "run"; code: string; output: string }
  | { kind: "text"; text: string };

function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: React.ReactNode }>(node))
    return textOf(node.props.children);
  return "";
}

function pieces(node: React.ReactNode, out: Piece[] = []): Piece[] {
  if (Array.isArray(node)) {
    for (const child of node) pieces(child, out);
    return out;
  }
  if (!isValidElement<Record<string, unknown>>(node)) return out;
  if (node.type === CodeBlock) {
    const props = node.props as {
      code: string;
      language: string;
      output?: string;
    };
    out.push({
      kind: "code",
      language: props.language,
      code: props.code,
      output: props.output,
    });
    return out;
  }
  if (node.type === CodeRunner) {
    const props = node.props as { code: string; output: string };
    out.push({ kind: "run", code: props.code, output: props.output });
    return out;
  }
  if (node.type === Typography.Text) {
    out.push({ kind: "text", text: textOf(node.props.children as never) });
    return out;
  }
  const tabs = node.props.tabs as { content: React.ReactNode }[] | undefined;
  if (Array.isArray(tabs)) {
    for (const tab of tabs) pieces(tab.content, out);
    return out;
  }
  return pieces(node.props.children as React.ReactNode, out);
}

function compiles(code: string): boolean {
  const check = spawnSync(
    "python3",
    ["-I", "-c", "import sys; compile(sys.stdin.read(), 'block', 'exec')"],
    { input: code, encoding: "utf8" },
  );
  return check.status === 0;
}

describe("task 10 text search lesson (Change 251)", () => {
  it("has four core subtopics, one advanced and their self-checks", () => {
    expect(lesson).toMatchObject({
      id: "text-search",
      routeSlug: "10-poisk-v-tekstovom-processore",
      title: "Поиск в текстовом процессоре",
      taskNumbers: [10],
      status: "published",
      accessTier: "free",
      masteryThreshold: 0.8,
    });
    const subtopics = lessonSubtopics(lesson);
    expect(subtopics.map(({ slug, level }) => [slug, level])).toEqual([
      ["oblast-i-snoski", "core"],
      ["slovo-i-registr", "core"],
      ["defis-i-podstroki", "core"],
      ["proverka-na-python", "core"],
      ["shablony-i-formaty", "advanced"],
    ]);
    expect(subtopics.map(({ checkpoint }) => checkpoint?.length ?? 0)).toEqual([
      3, 3, 3, 3, 3,
    ]);
    expect(lesson.checkpoint?.length).toBe(4);
    expect(lesson.finalLead).toBeTruthy();
    expect(lesson.finalSections?.length).toBe(4);
    expect(lesson.result).toBeDefined();
  });

  it("is the lesson of the catalog topic of task 10", async () => {
    expect(await findLessonByRouteSlug("10-poisk-v-tekstovom-processore")).toBe(
      lesson,
    );
    expect(
      lessonPublications.filter(({ taskNumbers }) => taskNumbers.includes(10)),
    ).toEqual([expect.objectContaining({ id: "text-search" })]);
    expect(
      topicCatalog.entries.find((entry) => entry.taskNumbers.includes(10)),
    ).toMatchObject({
      id: "text-search",
      routeSlug: "10-poisk-v-tekstovom-processore",
      status: "published",
    });
    expect(publicPaths).toContain(
      "/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski",
    );
    expect(publicPaths).toContain(
      "/ege/10-poisk-v-tekstovom-processore/praktika",
    );
  });

  it("runs every program that shows its output and compiles every Python snippet", () => {
    const files = path.resolve(
      process.cwd(),
      "../../content/lesson-files/topic-10",
    );
    let prelude = "";
    let earlier = "";
    let ran = 0;
    let compiled = 0;
    const run = (code: string) =>
      spawnSync("python3", ["-I", "-c", code], {
        encoding: "utf8",
        cwd: files,
      });
    const byId = new Map(lesson.theory.map((block) => [block.id, block]));
    for (const subtopic of lessonSubtopics(lesson)) {
      earlier = "";
      const page = subtopic.conceptIds.map((id) => byId.get(id)?.explanation);
      for (const piece of pieces(page)) {
        if (piece.kind === "run") {
          const result = run(prelude + piece.code);
          expect(result.status, result.stderr).toBe(0);
          expect(result.stdout.trim(), piece.code).toBe(piece.output.trim());
          ran += 1;
          continue;
        }
        if (piece.kind !== "code" || piece.language !== "python") continue;
        expect(compiles(piece.code), piece.code).toBe(true);
        compiled += 1;
        if (piece.output !== undefined && piece.code.includes("print")) {
          let result = run(prelude + piece.code);
          if (result.status !== 0 && earlier) {
            result = run(
              prelude +
                "import contextlib, io\n" +
                "with contextlib.redirect_stdout(io.StringIO()):\n" +
                `    exec(compile(${JSON.stringify(earlier)}, 'earlier', 'exec'))\n` +
                piece.code,
            );
          }
          expect(result.status, result.stderr).toBe(0);
          expect(result.stdout.trim(), piece.code).toBe(piece.output.trim());
          earlier += piece.code + "\n";
          ran += 1;
        } else {
          earlier += piece.code + "\n";
          if (!piece.code.includes("print")) prelude += piece.code + "\n";
        }
      }
    }
    expect(ran).toBe(4);
    expect(compiled).toBe(6);

    // Also verify the taught read_docx_main and read_odt_main exclude footnotes on real topic-10 files
    // (10-lighthouse.docx: 13 main vs 16 with footnotes; 10-observatory.odt: 8 main vs 12 with footnotes).
    const verifyXml = run(
      prelude +
        "\n" +
        'docx = read_docx_main("10-lighthouse.docx")\n' +
        'odt = read_odt_main("10-observatory.odt")\n' +
        'print(docx.lower().count("свет"), odt.lower().count("ночь"))\n',
    );
    expect(verifyXml.status, verifyXml.stderr).toBe(0);
    expect(verifyXml.stdout.trim()).toBe("13 8");
  }, 60_000);

  it("keeps spaces around inline code, links and emphasis", () => {
    const html = renderAuthoredLessonContent(authoredContent).innerHTML.replace(
      /<pre\b[^>]*>[\s\S]*?<\/pre>/gu,
      "",
    );
    expect([...html.matchAll(/<\/(?:code|var|a|strong)>[А-Яа-яЁё]/gu)]).toEqual(
      [],
    );
    expect([...html.matchAll(/[А-Яа-яЁё]<(?:code|var|a|strong)\b/gu)]).toEqual(
      [],
    );
  });

  it("uses every generated figure once, with the stepper and run block", () => {
    const container = renderAuthoredLessonContent(authoredContent);
    const media = Object.values(lessonMedia);
    const diagrams = media.filter((item) => item.kind === "diagram");
    expect(
      container.querySelectorAll("figure[data-lesson-diagram]"),
    ).toHaveLength(diagrams.length);
    expect(media.filter((item) => item.kind === "run")).toHaveLength(1);
    expect(container.querySelectorAll("img, video")).toHaveLength(0);
    expect(container.querySelectorAll("[data-topic-cheat-sheet]")).toHaveLength(
      1,
    );
    expect(
      container.querySelectorAll("[data-python-term]").length,
    ).toBeGreaterThanOrEqual(5);
    expect(container.querySelectorAll("aside, [role='note']")).toHaveLength(0);
  });
});
