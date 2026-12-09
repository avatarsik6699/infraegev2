import { createServerFn } from "@tanstack/react-start";
import {
  setResponseHeader,
  setResponseStatus,
} from "@tanstack/react-start/server";
import {
  loadRelatedPracticeTasks,
  loadStandaloneTask,
  practiceHubs,
} from "~/entities/practice-task";
import { sessionCookie } from "~/shared/api/session-cookie.server";
import {
  findOutlineSubtopicBySection,
  findTopicOutline,
  lessonPublications,
} from "~/entities/lesson";
import {
  courseLessonPublications,
  coursePublications,
  findCourseLessonOutline,
} from "~/entities/course";

export const getPracticeTask = createServerFn({ method: "GET" })
  .validator((id: string) => {
    if (typeof id !== "string" || !/^[a-z0-9][a-z0-9_-]{0,119}$/.test(id))
      return "";
    return id;
  })
  .handler(async ({ data }) => {
    const hasSession = Boolean(sessionCookie.header());
    if (!data) {
      setResponseHeader("Cache-Control", "no-store");
      setResponseStatus(404);
      return {
        status: "missing" as const,
        detail: null,
        links: [],
        relatedTasks: [],
      };
    }
    const result = await loadStandaloneTask(data);
    if (result.status !== "ready") {
      setResponseHeader("Cache-Control", "no-store");
      const errorStatus = { missing: 404, locked: 403, unavailable: 503 }[
        result.status
      ];
      setResponseStatus(errorStatus);
      return { ...result, links: [], relatedTasks: [] };
    }
    if (hasSession || !result.detail.catalogVisible) {
      setResponseHeader("Cache-Control", "private, no-store");
    }
    const hub = result.detail.catalogVisible
      ? practiceHubs.forExamNumbers(result.detail.examNumbers)
      : undefined;
    const relatedTasks = hub
      ? await loadRelatedPracticeTasks(hub.topicId, result.detail.task.id, 5)
      : [];
    // Change 245: resolve topic subtopics and section labels synchronously from
    // generated outlines without dynamically importing `.lesson.tsx` React trees.
    const links = (result.detail.theoryLinks ?? []).flatMap((link) => {
      const hash = link.section ? `#${link.section}` : "";
      const topic = lessonPublications.find(
        (item) => item.id === link.material_id && item.status === "published",
      );
      if (topic) {
        const outline = findTopicOutline(topic.routeSlug);
        const subtopic = outline
          ? (link.section &&
              findOutlineSubtopicBySection(outline, link.section)) ||
            outline.subtopics[0]
          : undefined;
        const label =
          (link.section && outline?.sectionLabels[link.section]) || "Теория";
        return [
          {
            href: subtopic
              ? `/ege/${topic.routeSlug}/${subtopic.slug}${hash}`
              : `/ege/${topic.routeSlug}${hash}`,
            label,
          },
        ];
      }
      const lesson = courseLessonPublications.find(
        (item) => item.id === link.material_id && item.status === "published",
      );
      const course = coursePublications.find(
        (item) =>
          item.status === "published" &&
          item.modules.some((module) =>
            module.lessonPlan.some((entry) => entry.id === link.material_id),
          ),
      );
      if (!lesson || !course) return [];
      const courseOutline = findCourseLessonOutline(
        course.routeSlug,
        lesson.routeSlug,
      );
      const label =
        (link.section && courseOutline?.sectionLabels[link.section]) ||
        "Теория";
      return [
        {
          href: `/courses/${course.routeSlug}/${lesson.routeSlug}${hash}`,
          label,
        },
      ];
    });
    return { ...result, links, relatedTasks };
  });
