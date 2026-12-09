import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { use } from "react";
import {
  findSubtopic,
  findTopicOutline,
  lessonPublications,
} from "~/entities/lesson";
import {
  getTopicLessonRouteData,
  TopicSubtopicPage,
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

export const Route = createFileRoute("/ege_/$slug/$subtopic")({
  beforeLoad: ({ params, location }) => {
    const renamed = legacyTopicRouteSlugs[params.slug];
    if (renamed)
      throw redirect({
        to: "/ege/$slug/$subtopic",
        params: { slug: renamed, subtopic: params.subtopic },
        hash: location.hash || undefined,
        statusCode: 301,
      });
  },
  loader: async ({
    params,
  }: {
    params: { slug: string; subtopic: string };
  }) => {
    const publication = lessonPublications.find(
      (item) => item.routeSlug === params.slug,
    );
    // Change 222 / 243: validate from the generated outline first, then preload the
    // topic module concurrently with practice and access reads.
    const outline = findTopicOutline(params.slug);
    const subtopicOutline = outline?.subtopics.find(
      (item) => item.slug === params.subtopic,
    );
    if (!publication || !outline || !subtopicOutline) throw notFound();
    // Change 192: every topic page knows the visitor's access, so the tree locks
    // paid subtopics of every topic alike; paid text renders from a loaded module,
    // never a suspended boundary, so SSR HTML stays complete without JavaScript.
    const [lesson, routeData, access] = await Promise.all([
      lazyValue.preload(outline.load),
      getTopicLessonRouteData({ data: params.slug }),
      getAccessState(),
    ]);
    const subtopic = findSubtopic(lesson, params.subtopic);
    if (!subtopic || !routeData) throw notFound();
    if (accessState.opens(access))
      await paidContent.preload(subtopic.paid?.load);
    // prices only for a visitor who meets the paywall here
    const offer =
      subtopic.paid && accessState.locks(access) ? await getOffer() : undefined;
    return { ...routeData, access, offer };
  },
  head: ({
    params,
    loaderData,
  }: {
    params: { slug: string; subtopic: string };
    loaderData?: { access?: AccessTypes.State };
  }) => {
    const publication = lessonPublications.find(
      (item) => item.routeSlug === params.slug,
    );
    const subtopics = findTopicOutline(params.slug)?.subtopics ?? [];
    const index = subtopics.findIndex((item) => item.slug === params.subtopic);
    const subtopic = subtopics[index];
    if (!publication || !subtopic) return {};
    const taskLabel = topicCatalog.formatTaskNumbers(publication.taskNumbers);
    const firstSlug = subtopics[0]?.slug ?? subtopic.slug;
    const title =
      index === 0
        ? `${taskLabel} ЕГЭ по информатике: ${publication.title} — Кодумка`
        : `${subtopic.title} — ${taskLabel} ЕГЭ по информатике — Кодумка`;
    // Change 194 / 252: each subtopic page carries the EGE task number and its own lead.
    const description = `${taskLabel} ЕГЭ по информатике (${publication.title}). ${subtopic.lead ?? publication.summary}`;
    const path = `/ege/${publication.routeSlug}/${subtopic.slug}`;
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
      subtopic.paid && accessState.locks(loaderData?.access),
    );
    const breadcrumbs = [
      { name: "Главная", path: "/" },
      { name: "Темы ЕГЭ", path: "/ege" },
      {
        name: `${taskLabel}. ${publication.title}`,
        path: `/ege/${publication.routeSlug}/${firstSlug}`,
      },
      ...(index > 0 ? [{ name: subtopic.title, path }] : []),
    ];
    return pageHead.withStructuredData(head, [
      pageHead.createBreadcrumbStructuredData(breadcrumbs),
      pageHead.createLearningResourceStructuredData({
        title,
        description,
        path,
        learningResourceType: "Урок",
        teaches: [publication.title, subtopic.title],
        hasPaywall,
        imagePath,
      }),
    ]);
  },
  component: TopicSubtopicRoute,
});

function TopicSubtopicRoute() {
  const params: { slug: string; subtopic: string } = Route.useParams();
  const data = Route.useLoaderData();
  const outline = findTopicOutline(params.slug);
  // Warmed by the loader; on hydration React waits for the chunk (Change 222).
  const lesson = outline ? use(lazyValue.promise(outline.load)) : undefined;
  const subtopic = lesson ? findSubtopic(lesson, params.subtopic) : undefined;
  if (!lesson || !subtopic) return null;
  return (
    <TopicSubtopicPage
      key={subtopic.slug}
      lesson={lesson}
      subtopic={subtopic}
      tasks={data.tasks}
      practiceUnavailable={data.practiceUnavailable}
      lockedTasks={data.lockedTasks}
      access={data.access}
      offer={data.offer}
    />
  );
}
