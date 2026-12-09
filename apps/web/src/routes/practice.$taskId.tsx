import {
  practiceCatalog,
  practiceTaskStatement,
} from "~/entities/practice-task";
import { createFileRoute } from "@tanstack/react-router";
import { topicCatalog } from "~/entities/topic-catalog";
import { PracticeTaskPage, getPracticeTask } from "~/pages/practice-task";
import { pageHead } from "~/shared/lib/seo";
export const Route = createFileRoute("/practice/$taskId")({
  validateSearch: practiceCatalog.taskSearch,
  loader: ({ params }) => getPracticeTask({ data: params.taskId }),
  staleTime: 0,
  // Change 194 / 249: thousands of tasks share a few topic titles, so the statement
  // makes each title and description its own; bare catalog tasks without hint or
  // explanation stay solvable with `noindex,follow` until explanations are authored.
  head: ({ loaderData, params }) => {
    const detail = loaderData?.detail;
    const task = detail?.task;
    const lead = task ? practiceTaskStatement.excerpt(task.statement, 45) : "";
    const hasStudyHelp = Boolean(
      task && (task.hint.length > 0 || task.solution.length > 0),
    );
    let robots: "index,follow" | "noindex,follow" | "noindex,nofollow" =
      "noindex,follow";
    if (!detail?.catalogVisible) robots = "noindex,nofollow";
    else if (hasStudyHelp) robots = "index,follow";
    const [firstExamNumber, ...restExamNumbers] = detail?.examNumbers ?? [];
    const examLabel =
      firstExamNumber !== undefined
        ? topicCatalog.formatTaskNumbers([firstExamNumber, ...restExamNumbers])
        : "";
    const title = task
      ? `${examLabel ? `${examLabel} ЕГЭ — ` : ""}${lead ? `${task.title}: ${lead}` : task.title} — Кодумка`
      : "Задача недоступна — Кодумка";
    const baseDescription =
      (task && practiceTaskStatement.excerpt(task.statement, 160)) ||
      detail?.answerInstruction ||
      "Самостоятельная практика по информатике.";
    const description = examLabel
      ? `${examLabel} ЕГЭ по информатике. ${baseDescription}`
      : baseDescription;
    const path = `/practice/${params.taskId}`;
    const imagePath =
      detail && detail.examNumbers.length > 0
        ? pageHead.topicOgImagePath(detail.examNumbers)
        : undefined;
    const head = pageHead.create({
      title,
      description,
      path,
      type: "article",
      robots,
      imagePath,
      imageAlt: examLabel ? `${examLabel} ЕГЭ по информатике` : undefined,
    });
    if (!task || !detail?.catalogVisible) return head;
    return pageHead.withStructuredData(head, [
      pageHead.createBreadcrumbStructuredData([
        { name: "Главная", path: "/" },
        { name: "Практика", path: "/practice" },
        { name: examLabel ? `${examLabel}: ${task.title}` : task.title, path },
      ]),
      pageHead.createLearningResourceStructuredData({
        title,
        description,
        path,
        learningResourceType: "Задача ЕГЭ",
        teaches: [examLabel ? `${examLabel}. ${task.title}` : task.title],
        imagePath,
      }),
    ]);
  },
  component: PracticeTaskRoute,
});
function PracticeTaskRoute() {
  return (
    <PracticeTaskPage
      key={Route.useParams().taskId}
      result={Route.useLoaderData()}
      search={Route.useSearch()}
    />
  );
}
