import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { practiceHubs } from "~/entities/practice-task";
import { RelatedPracticeTasks } from "~/pages/practice-task/components/related-practice-tasks";

vi.mock("~/shared/components/action-link", () => ({
  ActionLink: (props: {
    children?: React.ReactNode;
    to: string;
    params?: Record<string, string>;
    className?: string;
  }) => {
    const href = Object.entries(props.params ?? {}).reduce(
      (path, [key, value]) =>
        path.replace(`{$${key}}`, value).replace(`$${key}`, value),
      props.to,
    );
    return (
      <a href={href} className={props.className}>
        {props.children}
      </a>
    );
  },
}));

afterEach(cleanup);

describe("practice EGE hubs (Change 253)", () => {
  it("defines 25 canonical hubs covering EGE numbers 1–27 with 19–21 aliases", () => {
    const all = practiceHubs.all();
    expect(all).toHaveLength(25);
    expect(all.flatMap((hub) => hub.taskNumbers)).toEqual(
      Array.from({ length: 27 }, (_, index) => index + 1),
    );
    expect(practiceHubs.resolve("10")).toMatchObject({
      kind: "hub",
      hub: { topicId: "ege-10", path: "/practice/ege-10" },
    });
    expect(practiceHubs.resolve("19-21")).toMatchObject({
      kind: "hub",
      hub: { topicId: "ege-19-21", path: "/practice/ege-19-21" },
    });
    expect(practiceHubs.resolve("19")).toMatchObject({
      kind: "redirect",
      toParam: "19-21",
    });
    expect(practiceHubs.resolve("20")).toMatchObject({
      kind: "redirect",
      toParam: "19-21",
    });
    expect(practiceHubs.resolve("21")).toMatchObject({
      kind: "redirect",
      toParam: "19-21",
    });
    expect(practiceHubs.resolve("99")).toEqual({ kind: "not-found" });
    expect(practiceHubs.resolve("abc")).toEqual({ kind: "not-found" });
  });

  it("applies the ≥ 5 public tasks threshold for hub indexing", () => {
    expect(practiceHubs.MIN_INDEXABLE_TASKS).toBe(5);
    expect(practiceHubs.isIndexable(0)).toBe(false);
    expect(practiceHubs.isIndexable(4)).toBe(false);
    expect(practiceHubs.isIndexable(5)).toBe(true);
    expect(practiceHubs.isIndexable(8)).toBe(true);
  });

  it("maps exam numbers to canonical hubs and computes clean pagination hrefs", () => {
    expect(practiceHubs.forExamNumbers([10])?.path).toBe("/practice/ege-10");
    expect(practiceHubs.forExamNumbers([19, 20, 21])?.path).toBe(
      "/practice/ege-19-21",
    );
    expect(practiceHubs.forExamNumbers([])).toBeUndefined();
    expect(practiceHubs.pageHref("10", 1)).toBe("/practice/ege-10");
    expect(practiceHubs.pageHref("10", 2)).toBe("/practice/ege-10?page=2");
    expect(practiceHubs.neighbours("10").previous?.param).toBe("9");
    expect(practiceHubs.neighbours("10").next?.param).toBe("11");
  });

  it("renders related practice tasks with links to each task and the topic hub", () => {
    const hub = practiceHubs.forExamNumbers([10]);
    render(
      <RelatedPracticeTasks
        hub={hub}
        tasks={[
          {
            id: "task-10-pub-02",
            title: "Поиск слова «свет» без сносок (.docx)",
            excerpt: "Определите, сколько раз встречается слово свет...",
            difficulty: 1,
          },
          {
            id: "task-10-pub-03",
            title: "Поиск слова «лес» в главе II (.odt)",
            excerpt: "Определите, сколько раз встречается слово лес...",
            difficulty: 2,
          },
        ]}
      />,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Похожие задачи" }),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: "Поиск слова «свет» без сносок (.docx)" })
        .getAttribute("href"),
    ).toBe("/practice/task-10-pub-02");
    expect(
      screen
        .getByRole("link", { name: "Все задачи (Задание 10)" })
        .getAttribute("href"),
    ).toBe("/practice/ege-10");
  });
});
