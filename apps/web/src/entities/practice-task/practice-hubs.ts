import { examTopicDefinitions } from "~/shared/config/exam-topics.mjs";

export type PracticeHub = {
  readonly param: string;
  readonly topicId: string;
  readonly path: string;
  readonly examTopicId: string;
  readonly taskNumbers: readonly [number, ...number[]];
  readonly title: string;
  readonly summary: string;
};

export type PracticeHubResolution =
  | { readonly kind: "hub"; readonly hub: PracticeHub }
  | {
      readonly kind: "redirect";
      readonly toParam: string;
      readonly hub: PracticeHub;
    }
  | { readonly kind: "not-found" };

/** SPEC §9 step 7.4: a hub is indexable once it has at least 5 public tasks. */
const MIN_INDEXABLE_TASKS = 5;

const hubs: readonly PracticeHub[] = Object.freeze(
  examTopicDefinitions.map((topic) => {
    const first = topic.taskNumbers[0];
    const last = topic.taskNumbers[topic.taskNumbers.length - 1];
    const param =
      first === last ? String(first) : `${String(first)}-${String(last)}`;
    return Object.freeze({
      param,
      topicId: `ege-${param}`,
      path: `/practice/ege-${param}`,
      examTopicId: topic.id,
      taskNumbers: topic.taskNumbers,
      title: topic.title,
      summary: topic.summary,
    });
  }),
);

const byParam = new Map(hubs.map((hub) => [hub.param, hub]));

const aliasToHub = new Map<string, PracticeHub>();
for (const hub of hubs) {
  if (hub.taskNumbers.length > 1) {
    for (const num of hub.taskNumbers) {
      aliasToHub.set(String(num), hub);
    }
  }
}

export const practiceHubs = {
  MIN_INDEXABLE_TASKS,
  all(): readonly PracticeHub[] {
    return hubs;
  },
  isIndexable(totalTasks: number): boolean {
    return totalTasks >= MIN_INDEXABLE_TASKS;
  },
  resolve(rawParam: string): PracticeHubResolution {
    const normalized = rawParam.trim().toLowerCase();
    const direct = byParam.get(normalized);
    if (direct) return { kind: "hub", hub: direct };
    const aliased = aliasToHub.get(normalized);
    if (aliased)
      return { kind: "redirect", toParam: aliased.param, hub: aliased };
    return { kind: "not-found" };
  },
  forExamNumbers(numbers: readonly number[]): PracticeHub | undefined {
    const first = numbers[0];
    if (first === undefined) return undefined;
    return hubs.find((hub) => hub.taskNumbers.includes(first));
  },
  pageHref(param: string, page?: number): string {
    return page && page > 1
      ? `/practice/ege-${param}?page=${String(page)}`
      : `/practice/ege-${param}`;
  },
  neighbours(param: string): {
    previous?: PracticeHub;
    next?: PracticeHub;
  } {
    const index = hubs.findIndex((hub) => hub.param === param);
    if (index === -1) return {};
    return {
      previous: index > 0 ? hubs[index - 1] : undefined,
      next: index + 1 < hubs.length ? hubs[index + 1] : undefined,
    };
  },
} as const;
