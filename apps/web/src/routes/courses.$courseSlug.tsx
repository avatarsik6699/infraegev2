import { createFileRoute, notFound } from "@tanstack/react-router";
import {
  courseCatalog,
  findCourseByRouteSlug,
  findCoursePublicationByRouteSlug,
  getCourseLessons,
} from "~/entities/course";
import { getCoursePracticeSummary } from "~/entities/practice-task";
import { CourseOverviewPage } from "~/pages/course-overview";
import { pageHead } from "~/shared/lib/seo";

export const Route = createFileRoute("/courses/$courseSlug")({
  loader: async ({ params }) => {
    const course = findCoursePublicationByRouteSlug(params.courseSlug);
    if (!course) throw notFound();
    return {
      course,
      practiceSummary: await getCoursePracticeSummary({ data: course.id }),
    };
  },
  head: ({ loaderData }) => {
    const course = loaderData?.course;
    if (!course) return {};
    const catalogEntry = courseCatalog.entries.find(
      (item) => item.id === course.id,
    );
    const lessonCount =
      catalogEntry?.status === "published" ? catalogEntry.lessonCount : 0;
    const title = course.title.includes("ЕГЭ")
      ? `${course.title} по информатике — Кодумка`
      : `${course.title} для ЕГЭ по информатике — Кодумка`;
    const description = lessonCount
      ? `${course.title} (${lessonCount} уроков с практикой и разборами). ${course.summary}`
      : course.summary;
    const path = `/courses/${course.routeSlug}`;
    const imagePath = pageHead.courseOgImagePath(course.routeSlug);
    const hasPaidLessons =
      catalogEntry?.status === "published" &&
      catalogEntry.advancedLessonIds.length > 0;
    const head = pageHead.create({
      title,
      description,
      path,
      noIndex: course.status !== "published",
      imagePath,
      imageAlt: `${course.title} — Кодумка`,
    });
    return pageHead.withStructuredData(head, [
      pageHead.createBreadcrumbStructuredData([
        { name: "Главная", path: "/" },
        { name: "Мини-курсы", path: "/courses" },
        { name: course.title, path },
      ]),
      pageHead.createCourseStructuredData({
        name: course.title,
        description,
        path,
        isAccessibleForFree: !hasPaidLessons,
        teaches: course.modules.map((module) => module.title),
      }),
    ]);
  },
  component: CourseOverviewRoute,
});

function CourseOverviewRoute() {
  const params = Route.useParams();
  const data = Route.useLoaderData();
  const course = findCourseByRouteSlug(params.courseSlug);
  if (!course) return null;
  return (
    <CourseOverviewPage
      practiceSummary={data.practiceSummary}
      course={course}
      lessons={getCourseLessons(course)}
    />
  );
}
