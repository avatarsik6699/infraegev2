import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { use } from "react";
import { legacyCourseLessonRouteSlugs } from "~/shared/config/legacy-routes";
import {
  findCourseByRouteSlug,
  findCourseLessonOutline,
  findCourseLessonPublicationByRouteSlugs,
  findCoursePublicationByRouteSlug,
} from "~/entities/course";
import { getCoursePracticeSummary } from "~/entities/practice-task";
import {
  CourseLessonPage,
  getCourseLessonRouteData,
} from "~/pages/course-lesson";
import {
  accessState,
  getAccessState,
  type AccessTypes,
} from "~/entities/access";
import { getOffer } from "~/entities/billing";
import { lazyValue } from "~/shared/lib/lazy-value";
import { paidContent } from "~/shared/lib/paid-content";
import { pageHead } from "~/shared/lib/seo";

type CourseLessonLoaderData =
  Awaited<ReturnType<typeof getCourseLessonRouteData>> extends infer TRouteData
    ? TRouteData
    : never;

function courseLessonHead(
  loaderData:
    | ({
        course: NonNullable<
          ReturnType<typeof findCoursePublicationByRouteSlug>
        >;
        lesson: NonNullable<
          ReturnType<typeof findCourseLessonPublicationByRouteSlugs>
        >;
      } & NonNullable<CourseLessonLoaderData> & {
          access?: AccessTypes.State;
        })
    | undefined,
) {
  if (!loaderData) return {};
  const { course, lesson } = loaderData;
  const title = course.title.includes("ЕГЭ")
    ? `${lesson.title} — ${course.title} — Кодумка`
    : `${lesson.title} — ${course.title} для ЕГЭ — Кодумка`;
  const description = `Урок курса «${course.title}»: ${lesson.title}. ${lesson.summary}`;
  const path = `/courses/${course.routeSlug}/${lesson.routeSlug}`;
  const imagePath = pageHead.courseOgImagePath(course.routeSlug);
  const head = pageHead.create({
    title,
    description,
    path,
    type: "article",
    noIndex: [course.status, lesson.status].some(
      (status) => status !== "published",
    ),
    imagePath,
    imageAlt: `${course.title} — Кодумка`,
  });
  // Change 192 / 249 / 252: emit paywall JSON-LD only when the paywall gate is rendered.
  const hasPaywall = Boolean(
    findCourseLessonOutline(course.routeSlug, lesson.routeSlug)?.paid &&
    accessState.locks(loaderData.access),
  );
  return pageHead.withStructuredData(head, [
    pageHead.createBreadcrumbStructuredData([
      { name: "Главная", path: "/" },
      { name: "Мини-курсы", path: "/courses" },
      { name: course.title, path: `/courses/${course.routeSlug}` },
      { name: lesson.title, path },
    ]),
    pageHead.createLearningResourceStructuredData({
      title,
      description,
      path,
      learningResourceType: "Урок",
      teaches: [course.title, lesson.title],
      hasPaywall,
      imagePath,
    }),
  ]);
}

/** The rail's mastered checks are optional: a failed summary marks nothing. */
const getCourseLessonRouteSummary = (courseId: string) =>
  getCoursePracticeSummary({ data: courseId }).catch(() => null);

export const Route = createFileRoute("/courses_/$courseSlug/$lessonSlug")({
  // Change 206: lessons of the first production release keep answering after the rebuild.
  beforeLoad: ({ params }) => {
    const renamed =
      legacyCourseLessonRouteSlugs[params.courseSlug]?.[params.lessonSlug];
    if (renamed)
      throw redirect({
        to: "/courses/$courseSlug/$lessonSlug",
        params: { courseSlug: params.courseSlug, lessonSlug: renamed },
        statusCode: 301,
      });
  },
  loader: async ({ params }) => {
    const course = findCoursePublicationByRouteSlug(params.courseSlug);
    const lesson = findCourseLessonPublicationByRouteSlugs(
      params.courseSlug,
      params.lessonSlug,
    );
    if (!course || !lesson) throw notFound();
    // Change 222 / 243: preload only this lesson's module concurrently with API reads.
    const outline = findCourseLessonOutline(
      params.courseSlug,
      params.lessonSlug,
    );
    const [definition, routeData, practiceSummary, access] = await Promise.all([
      outline ? lazyValue.preload(outline.load) : Promise.resolve(undefined),
      getCourseLessonRouteData({
        data: {
          courseRouteSlug: params.courseSlug,
          lessonRouteSlug: params.lessonSlug,
        },
      }),
      getCourseLessonRouteSummary(course.id),
      // Change 192: every lesson knows the visitor's access, so the rail locks
      // paid lessons alike.
      getAccessState(),
    ]);
    if (!routeData) throw notFound();
    if (accessState.opens(access))
      await paidContent.preload(definition?.paid?.load);
    const offer =
      definition?.paid && accessState.locks(access)
        ? await getOffer()
        : undefined;
    return {
      course,
      lesson,
      tasks: routeData.tasks,
      lockedTasks: routeData.lockedTasks,
      practiceUnavailable: routeData.practiceUnavailable,
      practiceSummary,
      access,
      offer,
    };
  },
  head: ({ loaderData }) => courseLessonHead(loaderData),
  component: CourseLessonRoute,
});

function CourseLessonRoute() {
  const params = Route.useParams();
  const data = Route.useLoaderData();
  const course = findCourseByRouteSlug(params.courseSlug);
  const outline = findCourseLessonOutline(params.courseSlug, params.lessonSlug);
  // Warmed by the loader; on hydration React waits for the chunk (Change 222).
  const lesson = outline ? use(lazyValue.promise(outline.load)) : undefined;
  if (!course || !lesson) return null;
  return (
    <CourseLessonPage
      course={course}
      lesson={lesson}
      tasks={data.tasks}
      practiceUnavailable={data.practiceUnavailable}
      practiceSummary={data.practiceSummary}
      lockedTasks={data.lockedTasks}
      access={data.access}
      offer={data.offer}
    />
  );
}
