import { examTopicDefinitions } from "~/shared/config/exam-topics.mjs";
import { lessonPublications } from "~/shared/config/lesson-publication.mjs";
import { topicSubtopicFacts } from "~/shared/config/topic-subtopic-facts.gen";
import type { TopicCatalogTypes } from "./topic-catalog.types";

/**
 * Change 245: generated from lesson sources into `shared/config/topic-subtopic-facts.gen.ts`
 * so the prerendered home never loads lesson content and respects strict FSD layer boundaries.
 * Links open the first subtopic directly instead of the topic address that redirects (Change 194).
 */
const publicationById = new Map(
  lessonPublications.map(
    (publication) => [publication.id, publication] as const,
  ),
);

const entries: readonly TopicCatalogTypes.Entry[] = examTopicDefinitions.map(
  (definition) => {
    const publication = publicationById.get(definition.id);
    if (publication?.status !== "published") {
      return { ...definition, status: "planned" };
    }
    const facts = topicSubtopicFacts[definition.id];

    return {
      ...definition,
      taskNumbers: publication.taskNumbers,
      title: publication.title,
      summary: publication.summary,
      status: "published",
      routeSlug: publication.routeSlug,
      subtopicCount: facts?.count ?? 0,
      firstSubtopic: facts?.first ?? "",
    };
  },
);

function formatTaskNumbers(taskNumbers: TopicCatalogTypes.TaskNumbers): string {
  if (taskNumbers.length === 1) {
    return `Задание ${String(taskNumbers[0])}`;
  }

  const consecutive = taskNumbers.every(
    (taskNumber, index) =>
      index === 0 || taskNumber === taskNumbers[index - 1] + 1,
  );

  return consecutive
    ? `Задания ${String(taskNumbers[0])}–${String(taskNumbers.at(-1))}`
    : `Задания ${taskNumbers.join(", ")}`;
}

/** The first subtopic of a published topic, by its route slug. */
function firstSubtopic(routeSlug: string): string | undefined {
  const entry = entries.find(
    (item) => item.status === "published" && item.routeSlug === routeSlug,
  );
  return entry?.status === "published" ? entry.firstSubtopic : undefined;
}

export const topicCatalog = {
  entries,
  formatTaskNumbers,
  firstSubtopic,
} as const;
