import { setResponseHeader } from "@tanstack/react-start/server";
import { sessionCookie } from "~/shared/api/session-cookie.server";
import type { components } from "~/shared/api/schema";
import type { PracticeCatalogTypes } from "../practice-catalog.types";
import { projectPracticeTask } from "./load-practice-tasks.server";
import { practiceServerClient } from "./practice-server-client.server";

export async function fetchPracticeCatalog(
  search: PracticeCatalogTypes.Search,
) {
  if (search.invalid)
    return { status: "invalid" as const, page: null, facets: null };
  try {
    const query = {
      q: search.q,
      topics: search.topics,
      sort: search.sort,
      limit: search.limit,
      skill: search.skill,
      exam_number: search.exam_number,
      difficulty: search.difficulty,
      page: search.page,
    };
    // Change 191 (F1): the page and the filter facets are independent requests.
    const [result, facets] = await Promise.all([
      practiceServerClient.GET("/api/tasks", {
        params: { query },
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      }),
      practiceServerClient.GET("/api/tasks/facets", {
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      }),
    ]);
    if (result.response.status === 422)
      return { status: "invalid" as const, page: null, facets: null };
    if (!result.response.ok || !result.data)
      throw new Error("Practice unavailable");
    if (!facets.response.ok || !facets.data)
      throw new Error("Practice facets unavailable");
    return { status: "ready" as const, page: result.data, facets: facets.data };
  } catch {
    return { status: "unavailable" as const, page: null, facets: null };
  }
}

/** Change 253: topic counts for indexable /practice/ege-$number hubs in sitemap. */
export async function fetchPracticeFacets() {
  try {
    const facets = await practiceServerClient.GET("/api/tasks/facets", {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!facets.response.ok || !facets.data) return null;
    return facets.data;
  } catch {
    return null;
  }
}

/** Change 253: up to 5 related catalog tasks of the same EGE topic for /practice/$taskId. */
export async function fetchRelatedTasks(
  topicId: string,
  excludeId: string,
  limit = 5,
) {
  try {
    const result = await practiceServerClient.GET("/api/tasks", {
      params: {
        query: {
          topics: [topicId],
          sort: "default",
          limit: 10,
          page: 1,
        },
      },
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!result.response.ok || !result.data) return [];
    return result.data.tasks
      .filter((item) => item.id !== excludeId)
      .slice(0, limit)
      .map((item) => ({
        id: item.id,
        title: item.title,
        excerpt: item.short_description ?? "",
        difficulty: item.difficulty,
        examNumbers: item.exam_numbers,
      }));
  } catch {
    return [];
  }
}

/** Change 191 (F2): a few matching tasks and the total while the student types. */
export async function fetchPracticeSuggestions(
  search: PracticeCatalogTypes.Search,
) {
  const q = search.q?.trim();
  if (search.invalid || !q || q.length < 2)
    return { status: "ready" as const, tasks: [], total: 0 };
  try {
    const result = await practiceServerClient.GET("/api/tasks/suggest", {
      params: {
        query: {
          q,
          topics: search.topics,
          skill: search.skill,
          exam_number: search.exam_number,
          difficulty: search.difficulty,
          sort: search.sort,
        },
      },
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!result.response.ok || !result.data)
      throw new Error("Suggestions unavailable");
    return { status: "ready" as const, ...result.data };
  } catch {
    return { status: "unavailable" as const, tasks: [], total: 0 };
  }
}

export async function fetchStandaloneTask(id: string) {
  // Change 192: a paid task opens for a session with access, so the cookie goes too.
  const cookie = sessionCookie.header();
  // a page rendered for a session may carry a paid statement: never cache it shared
  if (cookie) setResponseHeader("Cache-Control", "private, no-store");
  try {
    const result = await practiceServerClient.GET("/api/tasks/{task_id}", {
      params: { path: { task_id: id } },
      headers: cookie ? { cookie } : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (result.response.status === 404)
      return { status: "missing" as const, detail: null };
    if (result.response.status === 403)
      return { status: "locked" as const, detail: null };
    if (!result.response.ok || !result.data)
      throw new Error("Practice unavailable");
    const raw: components["schemas"]["PublicTask"] = result.data;
    return {
      status: "ready" as const,
      detail: {
        task: projectPracticeTask(raw, ""),
        sources: raw.content.sources,
        theoryLinks: raw.content.theory_links,
        catalogVisible: raw.content.catalog_visible,
        answerInstruction: raw.content.answer_instruction,
        examNumbers: raw.content.exam_numbers ?? [],
        difficulty: raw.content.difficulty,
        estimatedMinutes: raw.content.estimated_minutes,
      },
    };
  } catch {
    return { status: "unavailable" as const, detail: null };
  }
}
