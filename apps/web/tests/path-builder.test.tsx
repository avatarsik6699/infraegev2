import type { ComponentProps } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PathBuilder,
  decimalSum,
  startState,
  statusText,
  step,
} from "~/shared/components/learning-content";

const flags = vi.hoisted(() => ({ enhanced: true }));
vi.mock("~/shared/lib/use-is-enhanced", () => ({
  useIsEnhanced: () => flags.enhanced,
}));

afterEach(() => {
  flags.enhanced = true;
});

const graph: Omit<ComponentProps<typeof PathBuilder>, "caption"> = {
  width: 660,
  height: 175,
  nodes: [
    { id: 100, x: 478.0, y: 104.2 },
    { id: 12, x: 626.0, y: 104.2 },
    { id: 6, x: 34.0, y: 104.2 },
    { id: 7, x: 330.0, y: 62.2 },
    { id: 1, x: 182.0, y: 104.2 },
    { id: 4, x: 330.0, y: 146.2 },
  ],
  edges: [
    {
      from: 100,
      to: 12,
      weight: "1.0",
      path: "M 495.0 104.2 Q 552.0 104.2 599.0 104.2",
      arrow: "M 608.0 104.2 L 599.0 108.7 L 599.0 99.7 Z",
      label: { x: 552.0, y: 104.2, width: 30.8 },
    },
    {
      from: 6,
      to: 7,
      weight: "7.0",
      path: "M 45.2 91.5 Q 164.1 -43.2 307.2 47.7",
      arrow: "M 314.8 52.5 L 304.8 51.5 L 309.6 43.9 Z",
      label: { x: 173.0, y: 20.0, width: 30.8 },
    },
    {
      from: 6,
      to: 1,
      weight: "1.0",
      path: "M 51.0 104.2 Q 108.0 104.2 155.0 104.2",
      arrow: "M 164.0 104.2 L 155.0 108.7 L 155.0 99.7 Z",
      label: { x: 108.0, y: 104.2, width: 30.8 },
    },
    {
      from: 1,
      to: 7,
      weight: "5.5",
      path: "M 198.4 99.6 Q 256.0 83.2 304.0 69.6",
      arrow: "M 312.7 67.1 L 305.3 73.9 L 302.8 65.2 Z",
      label: { x: 267.8, y: 79.9, width: 30.8 },
    },
    {
      from: 7,
      to: 100,
      weight: "2.0",
      path: "M 346.4 66.8 Q 404.0 83.2 452.0 96.8",
      arrow: "M 460.7 99.3 L 450.8 101.2 L 453.3 92.5 Z",
      label: { x: 392.2, y: 79.9, width: 30.8 },
    },
    {
      from: 4,
      to: 100,
      weight: "8.0",
      path: "M 346.4 141.6 Q 404.0 125.2 452.0 111.6",
      arrow: "M 460.7 109.1 L 453.3 115.9 L 450.8 107.2 Z",
      label: { x: 392.2, y: 128.6, width: 30.8 },
    },
    {
      from: 1,
      to: 100,
      weight: "12.0",
      path: "M 199.0 104.2 Q 330.0 104.2 451.0 104.2",
      arrow: "M 460.0 104.2 L 451.0 108.7 L 451.0 99.7 Z",
      label: { x: 330.0, y: 104.2, width: 38.4 },
    },
    {
      from: 1,
      to: 4,
      weight: "2.5",
      path: "M 198.4 108.8 Q 256.0 125.2 304.0 138.8",
      arrow: "M 312.7 141.3 L 302.8 143.2 L 305.3 134.5 Z",
      label: { x: 267.8, y: 128.6, width: 30.8 },
    },
  ],
  source: 1,
  target: 100,
  shortest: "7.5",
};

const walk = (...vertices: number[]) =>
  vertices.reduce((state, v) => step(graph, state, v), startState(graph));

describe("path rules", () => {
  it("adds decimal weights exactly", () => {
    expect(decimalSum(["2", "1", "3"])).toBe("6");
    expect(decimalSum(["0.1", "0.2"])).toBe("0.3");
    expect(decimalSum(["2.4", "1.3", "3.2"])).toBe("6.9");
    expect(decimalSum(["4.1", "2.9"])).toBe("7");
  });

  it("moves only along arrows and explains a refused move", () => {
    const refused = walk(7, 1);
    expect(refused.path).toEqual([1, 7]);
    expect(statusText(graph, refused)).toBe(
      "Путь: 1 → 7 · длина 5.5. Из 7 в 1 ребра нет: стрелка идёт только 1 → 7",
    );
  });

  it("compares the finished path with the shortest one", () => {
    expect(statusText(graph, walk(7, 100))).toBe(
      "Путь: 1 → 7 → 100 · длина 5.5 + 2.0 = 7.5. Дошли до цели. Это кратчайший путь",
    );
    expect(statusText(graph, walk(4, 100))).toBe(
      "Путь: 1 → 4 → 100 · длина 2.5 + 8.0 = 10.5. Дошли до цели. Есть путь короче — попробуйте найти его",
    );
    expect(walk(100, 7).path).toEqual([1, 100]);
  });
});

describe("PathBuilder", () => {
  it("is a static picture of the graph without scripting", () => {
    flags.enhanced = false;
    const html = renderToStaticMarkup(
      <PathBuilder {...graph} caption="Подпись" />,
    );
    expect(html).toContain('role="img"');
    expect(html).not.toContain('role="button"');
    expect(html).not.toContain("Шаг назад");
    expect(html).toContain("Подпись");
  });

  it("builds a path from activated vertices, steps back and starts over", () => {
    render(<PathBuilder {...graph} caption="Подпись" />);
    const status = () => screen.getByText(/^Путь:/u).textContent;
    expect(status()).toBe("Путь: 1. Начинаем в вершине 1: выберите, куда идти");
    fireEvent.click(screen.getByRole("button", { name: "Вершина 6" }));
    fireEvent.click(screen.getByRole("button", { name: "Вершина 7" }));
    fireEvent.keyDown(screen.getByRole("button", { name: "Вершина 12" }), {
      key: "Enter",
    });
    expect(status()).toBe("Путь: 1 → 7 · длина 5.5. Из 7 в 12 ребра нет");
    fireEvent.click(screen.getByRole("button", { name: "Шаг назад" }));
    expect(status()).toBe("Путь: 1. Начинаем в вершине 1: выберите, куда идти");
    fireEvent.click(screen.getByRole("button", { name: "Сначала" }));
    expect(status()).toBe("Путь: 1. Начинаем в вершине 1: выберите, куда идти");
    expect(screen.getByText(/^Путь:/u).getAttribute("aria-live")).toBe(
      "polite",
    );
  });
});
