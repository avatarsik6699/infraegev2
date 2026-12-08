import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppProviders } from "~/app";
import { useLessonProgressStatus } from "~/features/lesson-progress";
import { usePracticeProgress } from "~/features/practice-progress";
import { lazyValue } from "~/shared/lib/lazy-value";
import { tokenize } from "~/shared/lib/sheet-eval";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    useRouterState: () => ({ isLoading: false, matches: [] }),
  };
});

vi.mock("~/shared/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("~/shared/api")>();
  return {
    ...actual,
    apiClient: {
      GET: mocks.get,
    },
  };
});

const Probe: React.FC = () => {
  const lessonStatus = useLessonProgressStatus();
  const practiceStatus = usePracticeProgress((state) => state.status);
  const practiceHistory = usePracticeProgress((state) => state.history);
  return (
    <div>
      <span data-testid="lesson-status">{lessonStatus}</span>
      <span data-testid="practice-status">{practiceStatus}</span>
      <span data-testid="standalone-count">
        {String(Object.keys(practiceHistory).length)}
      </span>
    </div>
  );
};

describe("Change 243 progress deduplication and helpers", () => {
  it("fetches GET /api/progress once for a signed-in learner and feeds both stores", async () => {
    mocks.get.mockImplementation((path: string) => {
      if (path === "/api/auth/session") {
        return Promise.resolve({
          response: { ok: true },
          data: {
            account: { id: "user-243", email: "u@example.com" },
            csrf_token: "csrf-token",
          },
        });
      }
      if (path === "/api/progress") {
        return Promise.resolve({
          response: { ok: true },
          data: {
            results: [
              {
                context_kind: "standalone",
                context_id: "standalone",
                task_id: "t-1",
                solution_revision: 1,
                exam_numbers: [16],
              },
            ],
          },
        });
      }
      return Promise.resolve({ response: { ok: false }, data: undefined });
    });

    render(
      <AppProviders>
        <Probe />
      </AppProviders>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("lesson-status").textContent).toBe("ready");
      expect(screen.getByTestId("practice-status").textContent).toBe("ready");
      expect(screen.getByTestId("standalone-count").textContent).toBe("1");
    });

    const progressCalls = mocks.get.mock.calls.filter(
      (call) => call[0] === "/api/progress",
    );
    expect(progressCalls).toHaveLength(1);
  });

  it("marks rejected lazyValue promises and retries cleanly on the next call", async () => {
    let attempt = 0;
    const loader = async () => {
      attempt += 1;
      if (attempt === 1) throw new Error("chunk failed");
      return "loaded";
    };

    const first = lazyValue.promise(loader);
    await expect(first).rejects.toThrow("chunk failed");
    expect((first as { status?: string }).status).toBe("rejected");

    const second = await lazyValue.preload(loader);
    expect(second).toBe("loaded");
  });

  it("reuses the shared tokenizer regex safely across repeated calls", () => {
    const first = tokenize("=СУММ(A1:A5)+B2");
    const second = tokenize("=ЕСЛИ(A1>0;1;0)");
    expect(first.map((tok) => tok.kind)).toEqual([
      "func",
      "op",
      "ref",
      "op",
      "op",
      "ref",
    ]);
    expect(second.map((tok) => tok.kind)).toEqual([
      "func",
      "op",
      "ref",
      "op",
      "num",
      "op",
      "num",
      "op",
      "num",
      "op",
    ]);
  });
});
