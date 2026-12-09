import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { use } from "react";
import { findTopicOutline, lessonPublications } from "~/entities/lesson";
import {
  getTopicLessonRouteData,
  TopicPracticePage,
} from "~/pages/topic-lesson";
import {
  accessState,
  getAccessState,
  type AccessTypes,
} from "~/entities/access";
import { getOffer } from "~/entities/billing";
import { topicCatalog } from "~/entities/topic-catalog";
import { legacyTopicRouteSlugs } from "~/shared/config/legacy-routes";
import { lazyValue } from "~/shared/lib/lazy-value";
import { paidContent } from "~/shared/lib/paid-content";
import { pageHead } from "~/shared/lib/seo";

export const Route = createFileRoute("/ege_/$slug/praktika")({
  beforeLoad: ({ params, location }) => {
    const renamed = legacyTopicRouteSlugs[params.slug];
    if (renamed)
      throw redirect({
        to: "/ege/$slug/praktika",
        params: { slug: renamed },
        hash: location.hash || undefined,
        statusCode: 301,
      });
  },
  loader: async ({ params }: { params: { slug: string } }) => {
    const publication = lessonPublications.find(
      (item) => item.routeSlug === params.slug,
    );
    // Change 222 / 243: preload this topic's module concurrently with practice and access reads.
    const outline = findTopicOutline(params.slug);
    if (!publication || !outline) throw notFound();
    const [lesson, routeData, access] = await Promise.all([
      lazyValue.preload(outline.load),
      getTopicLessonRouteData({ data: params.slug }),
      getAccessState(),
    ]);
    if (!routeData) throw notFound();
    if (accessState.opens(access))
      await paidContent.preload(lesson.paidPractice?.load);
    const offer =
      lesson.paidPractice && accessState.locks(access)
        ? await getOffer()
        : undefined;
    return { ...routeData, access, offer };
  },
  head: ({
    params,
    loaderData,
  }: {
    params: { slug: string };
    loaderData?: { access?: AccessTypes.State };
  }) => {
    const publication = lessonPublications.find(
      (item) => item.routeSlug === params.slug,
    );
    const outline = findTopicOutline(params.slug);
    if (!publication) return {};
    const taskLabel = topicCatalog.formatTaskNumbers(publication.taskNumbers);
    const firstSlug = outline?.subtopics[0]?.slug ?? "praktika";
    const title = `${taskLabel} ЕГЭ по информатике: практика и итог — ${publication.title} — Кодумка`;
    const description = `Итоговая практика, разбор ошибок и задачи в формате ЕГЭ по теме «${publication.title}» (${taskLabel}). ${publication.summary}`;
    const path = `/ege/${publication.routeSlug}/praktika`;
    const imagePath = pageHead.topicOgImagePath(publication.taskNumbers);
    const imageAlt = `${taskLabel} ЕГЭ по информатике: ${publication.title}`;
    const head = pageHead.create({
      title,
      description,
      path,
      type: "article",
      noIndex: publication.status !== "published",
      imagePath,
      imageAlt,
    });
    // Change 192 / 249 / 252: emit paywall JSON-LD only when the paywall gate is rendered.
    const hasPaywall = Boolean(
      outline?.paidPractice && accessState.locks(loaderData?.access),
    );
    return pageHead.withStructuredData(head, [
      pageHead.createBreadcrumbStructuredData([
        { name: "Главная", path: "/" },
        { name: "Темы ЕГЭ", path: "/ege" },
        {
          name: `${taskLabel}. ${publication.title}`,
          path: `/ege/${publication.routeSlug}/${firstSlug}`,
        },
        { name: "Практика и итог", path },
      ]),
      pageHead.createLearningResourceStructuredData({
        title,
        description,
        path,
        learningResourceType: "Практика",
        teaches: [publication.title],
        hasPaywall,
        imagePath,
      }),
    ]);
  },
  component: TopicPracticeRoute,
});

function TopicPracticeRoute() {
  const params: { slug: string } = Route.useParams();
  const data = Route.useLoaderData();
  const outline = findTopicOutline(params.slug);
  // Warmed by the loader; on hydration React waits for the chunk (Change 222).
  const lesson = outline ? use(lazyValue.promise(outline.load)) : undefined;
  if (!lesson) return null;
  return (
    <TopicPracticePage
      lesson={lesson}
      tasks={data.tasks}
      practiceUnavailable={data.practiceUnavailable}
      lockedTasks={data.lockedTasks}
      access={data.access}
      offer={data.offer}
    />
  );
}
