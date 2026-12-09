import { russianCount, russianForms } from "~/shared/lib/russian-count";
import { examTopicDefinitions } from "~/shared/config/exam-topics.mjs";
import type { PracticeCatalogTypes } from "./practice-catalog.types";

/** Change 191 (F6): old single-number links of a merged topic (ege-20 → ege-19-21). */
const topicAliases = new Map(
  examTopicDefinitions
    .filter((topic) => topic.taskNumbers.length > 1)
    .flatMap((topic) => {
      const id = `ege-${String(topic.taskNumbers[0])}-${String(topic.taskNumbers.at(-1))}`;
      return topic.taskNumbers.map((number) => [`ege-${String(number)}`, id]);
    }),
);

function search(value: Record<string, unknown>): PracticeCatalogTypes.Search {
  const result: PracticeCatalogTypes.Search =
    value.invalid === true ? { invalid: true } : {};
  if (value.q !== undefined && value.q !== "") {
    if (typeof value.q !== "string" || value.q.length > 200)
      result.invalid = true;
    else if (value.q.trim()) result.q = value.q.trim();
  }
  if (value.topics !== undefined) {
    const topics = Array.isArray(value.topics) ? value.topics : [value.topics];
    if (
      topics.length > 100 ||
      topics.some(
        (topic) =>
          typeof topic !== "string" ||
          !/^[a-z0-9][a-z0-9_-]{0,119}$/.test(topic),
      )
    )
      result.invalid = true;
    else if (topics.length)
      result.topics = [
        ...new Set(
          (topics as string[]).map((topic) => topicAliases.get(topic) ?? topic),
        ),
      ].sort();
  }
  if (
    value.sort !== undefined &&
    value.sort !== "" &&
    value.sort !== "default"
  ) {
    if (value.sort === "difficulty_asc" || value.sort === "difficulty_desc")
      result.sort = value.sort;
    else result.invalid = true;
  }
  if (value.limit !== undefined && value.limit !== "") {
    const limit = Number(value.limit);
    if (limit === 10 || limit === 30 || limit === 50 || limit === 100)
      result.limit = limit;
    else result.invalid = true;
  }
  for (const key of ["skill"] as const) {
    const raw = value[key];
    if (raw === undefined || raw === "") continue;
    if (
      typeof raw !== "string" ||
      raw.length > 120 ||
      (key === "skill" && !/^[a-z0-9][a-z0-9_-]*$/.test(raw))
    )
      result.invalid = true;
    else result[key] = raw;
  }
  for (const key of ["difficulty", "exam_number", "page"] as const) {
    const raw = value[key];
    if (raw === undefined || raw === "") continue;
    const number =
      typeof raw === "number" || typeof raw === "string" ? Number(raw) : NaN;
    if (
      !Number.isInteger(number) ||
      number < 1 ||
      number > { difficulty: 3, page: 100000, exam_number: 27 }[key]
    )
      result.invalid = true;
    else result[key] = number;
  }
  return result;
}

function href(value: PracticeCatalogTypes.Search) {
  const params = new URLSearchParams();
  for (const key of [
    "q",
    "sort",
    "limit",
    "skill",
    "exam_number",
    "difficulty",
    "page",
  ] as const) {
    if (value[key] !== undefined) params.set(key, String(value[key]));
  }
  for (const topic of value.topics ?? []) params.append("topics", topic);
  return `/practice${params.size ? `?${params.toString()}` : ""}`;
}

function taskSearch(
  value: Record<string, unknown>,
): PracticeCatalogTypes.TaskSearch {
  const parsed = search(value);
  if (parsed.invalid) return {};
  return parsed;
}

const skillLabels: Record<string, string> = {
  recursion: "Рекуррентные соотношения",
  "mutual-recursion": "Взаимная рекурсия",
  "recursive-procedure": "Рекурсивные процедуры",
  "binary-algorithm": "Двоичная запись числа",
  "digit-algorithm": "Алгоритмы с цифрами",
  "string-algorithm": "Преобразование строк",
  "file-processing": "Обработка файлов",
  sorting: "Сортировка",
  selection: "Отбор и фильтрация",
  python: "Алгоритмы на Python",
};

function skillLabel(slug: string) {
  return skillLabels[slug] ?? slug;
}

function canonicalTaskHref(id: string) {
  return `/practice/${encodeURIComponent(id)}`;
}

function taskHref(id: string, value: PracticeCatalogTypes.TaskSearch = {}) {
  const params = new URLSearchParams(href(value).split("?")[1]);
  return `${canonicalTaskHref(id)}${params.size ? `?${params.toString()}` : ""}`;
}

function returnHref(value: PracticeCatalogTypes.TaskSearch) {
  return href(value);
}

function difficultyLabel(value: number) {
  return ["Лёгкая", "Средняя", "Трудная"][value - 1] ?? "Сложность не указана";
}

function countLabel(count: number) {
  return russianCount.of(count, russianForms.task);
}

/** «16 номер. Рекуррентные выражения» (API facet label) → «ЕГЭ 16 · Рекуррентные выражения» (v5 mockup). */
const topicLabel = (label: string): string =>
  label.replace(/^(\d+(?:–\d+)?) номер\.\s*/u, "ЕГЭ $1 · ");

/** «№ 8», «№ 19–21» for a 19–21 task, nothing for a course task. */
function numberLabel(numbers: readonly number[]) {
  if (!numbers.length) return undefined;
  const last = numbers[numbers.length - 1];
  return numbers.length > 1
    ? `№ ${String(numbers[0])}–${String(last)}`
    : `№ ${String(numbers[0])}`;
}

export const practiceCatalog = {
  countLabel,
  numberLabel,
  topicLabel,
  skillLabel,
  search,
  href,
  taskSearch,
  canonicalTaskHref,
  taskHref,
  returnHref,
  difficultyLabel,
};
