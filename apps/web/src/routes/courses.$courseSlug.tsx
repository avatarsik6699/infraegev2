import { createFileRoute, notFound } from "@tanstack/react-router";
import {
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
    return course
      ? pageHead.create({
          title: `${course.title} — Кодумка`,
          description: course.summary,
          path: `/courses/${course.routeSlug}`,
          noIndex: course.status !== "published",
        })
      : {};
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
