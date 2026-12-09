import {
  practiceCatalog,
  practiceTaskStatement,
} from "~/entities/practice-task";
import { createFileRoute } from "@tanstack/react-router";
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
    return pageHead.create({
      title: task
        ? `${lead ? `${task.title}: ${lead}` : task.title} — Кодумка`
        : "Задача недоступна — Кодумка",
      description:
        (task && practiceTaskStatement.excerpt(task.statement, 160)) ||
        detail?.answerInstruction ||
        "Самостоятельная практика по информатике.",
      path: `/practice/${params.taskId}`,
      type: "article",
      robots,
    });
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
