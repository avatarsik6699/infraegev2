import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { coursePublications } from "~/entities/course";
import { examTopicDefinitions } from "~/shared/config/exam-topics.mjs";
import { ShareLink } from "~/shared/components/share-link";
import { pageHead } from "~/shared/lib/seo";

const clipboardMocks = vi.hoisted(() => ({
  shareLink: vi.fn(),
}));

vi.mock("~/shared/lib/clipboard", () => ({
  shareLink: clipboardMocks.shareLink,
}));

const publicDir = path.resolve(process.cwd(), "public");

function pngDimensions(filePath: string): { width: number; height: number } {
  const buf = readFileSync(filePath);
  // PNG signature + IHDR width/height big-endian at bytes 16..24
  expect(buf.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

afterEach(() => {
  cleanup();
  clipboardMocks.shareLink.mockReset();
});

describe("personalized OG cards and IndexNow key (Change 254)", () => {
  it("ships 25 EGE topic and 2 course 1200x630 PNG OG cards in public/og/", () => {
    for (const topic of examTopicDefinitions) {
      const ogPath = pageHead.topicOgImagePath(topic.taskNumbers);
      const dims = pngDimensions(path.join(publicDir, ogPath));
      expect(dims, ogPath).toEqual({ width: 1200, height: 630 });
    }
    for (const course of coursePublications.filter(
      (item) => item.status === "published",
    )) {
      const ogPath = pageHead.courseOgImagePath(course.routeSlug);
      const dims = pngDimensions(path.join(publicDir, ogPath));
      expect(dims, ogPath).toEqual({ width: 1200, height: 630 });
    }
  });

  it("wires custom OG imagePath and imageAlt into og:image, twitter:image and JSON-LD", () => {
    const head = pageHead.create({
      title: "Задание 10 — Кодумка",
      description: "Поиск в текстовом процессоре.",
      path: "/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski",
      imagePath: pageHead.topicOgImagePath([10]),
      imageAlt: "Задание 10 ЕГЭ по информатике",
    });
    expect(head.meta).toContainEqual({
      property: "og:image",
      content: "https://kodumka.ru/og/ege-10.png",
    });
    expect(head.meta).toContainEqual({
      name: "twitter:image",
      content: "https://kodumka.ru/og/ege-10.png",
    });
    expect(head.meta).toContainEqual({
      property: "og:image:alt",
      content: "Задание 10 ЕГЭ по информатике",
    });
    const ld = pageHead.createLearningResourceStructuredData({
      title: "Задание 10",
      description: "Описание.",
      path: "/ege/10-poisk-v-tekstovom-processore/oblast-i-snoski",
      imagePath: pageHead.topicOgImagePath([10]),
    });
    expect(ld.image).toBe("https://kodumka.ru/og/ege-10.png");
  });

  it("hosts the IndexNow verification key file in public/", () => {
    const key = readFileSync(
      path.join(publicDir, "kodumka-indexnow-2026.txt"),
      "utf8",
    ).trim();
    expect(key).toBe("kodumka-indexnow-2026");
  });
});

describe("ShareLink component (Change 254)", () => {
  it("shares the absolute canonical URL and announces copy confirmation", async () => {
    clipboardMocks.shareLink.mockResolvedValueOnce("copied");
    render(
      <ShareLink
        path="/practice/task-10-pub-01"
        title="Поиск слова «и» или «И» в главе II (.odt)"
      />,
    );
    const button = screen.getByRole("button", {
      name: "Поделиться: Поиск слова «и» или «И» в главе II (.odt)",
    });
    fireEvent.click(button);
    expect(clipboardMocks.shareLink).toHaveBeenCalledWith({
      title: "Поиск слова «и» или «И» в главе II (.odt)",
      url: "https://kodumka.ru/practice/task-10-pub-01",
    });
    expect(await screen.findByText("Ссылка скопирована")).toBeTruthy();
  });
});
