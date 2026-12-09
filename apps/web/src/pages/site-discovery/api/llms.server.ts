import { getOffer } from "~/entities/billing";
import { courseCatalog, coursePublications } from "~/entities/course";
import { findTopicOutline, lessonPracticeSlug } from "~/entities/lesson";
import { topicCatalog } from "~/entities/topic-catalog";
import { siteConfig } from "~/shared/config/site";

function buildLlmsMarkdown(billingEnabled: boolean): string {
  const origin = siteConfig.origin;
  const lines: string[] = [
    `# ${siteConfig.name}`,
    "",
    `> Подготовка к ЕГЭ по информатике 2027 (задания 1–27): пошаговая теория, схемы, разборы на Python и Excel, мини-курсы и банк задач с автоматической проверкой ответа.`,
    "",
    "## Основные разделы",
    "",
    `- [Главная](${origin}/): обзор подготовки к ЕГЭ по информатике 2027 и быстрый переход ко всем 25 темам.`,
    `- [Темы ЕГЭ 1–27](${origin}/ege): полный каталог из 25 тем ЕГЭ по спецификации ФИПИ 2027 с теорией и практикой.`,
    `- [Мини-курсы Python и Excel](${origin}/courses): самостоятельные курсы по программированию на Python (30 уроков) и электронным таблицам Excel (16 уроков).`,
    `- [Банк задач ЕГЭ](${origin}/practice): задачи с автоматической проверкой ответа, фильтрами по номеру задания, навыкам и сложности, а также отдельные подборки по номерам (${origin}/practice/ege-1 … ${origin}/practice/ege-27).`,
  ];

  if (billingEnabled) {
    lines.push(
      `- [Полный доступ](${origin}/pricing): условия разового доступа к сложным темам 17–27 и дополнительным разделам курсов без автопродления.`,
    );
  }

  lines.push("", "## Темы ЕГЭ по информатике 2027 (задания 1–27)", "");
  for (const entry of topicCatalog.entries) {
    if (entry.status !== "published" || !entry.routeSlug) continue;
    const outline = findTopicOutline(entry.routeSlug);
    const firstSlug = outline?.subtopics[0]?.slug ?? lessonPracticeSlug;
    const taskLabel = topicCatalog.formatTaskNumbers(entry.taskNumbers);
    const accessLabel =
      outline?.accessTier === "paid"
        ? "базовые подтемы бесплатно, сложные разделы по доступу"
        : "бесплатно";
    lines.push(
      `- [${taskLabel}. ${entry.title}](${origin}/ege/${entry.routeSlug}/${firstSlug}) (${accessLabel}): ${entry.summary}`,
    );
  }

  lines.push("", "## Мини-курсы", "");
  for (const course of coursePublications) {
    if (course.status !== "published") continue;
    const catalogEntry = courseCatalog.entries.find(
      (item) => item.id === course.id,
    );
    const lessonCount =
      catalogEntry?.status === "published" ? catalogEntry.lessonCount : 0;
    lines.push(
      `- [${course.title}](${origin}/courses/${course.routeSlug}) (${lessonCount} уроков): ${course.summary}`,
    );
  }

  lines.push(
    "",
    "## Индексация и правовые документы",
    "",
    `- [Sitemap](${origin}/sitemap.xml): индекс карты сайта (статические страницы и страницы задач практики с разборами).`,
    `- [Robots.txt](${origin}/robots.txt): правила обхода для поисковых роботов.`,
    `- [Политика конфиденциальности](${origin}/privacy): порядок обработки данных.`,
    "",
  );

  return lines.join("\n");
}

async function document() {
  const billing = Boolean((await getOffer().catch(() => undefined))?.billing);
  return new Response(buildLlmsMarkdown(billing), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

export const llmsTxt = {
  build: buildLlmsMarkdown,
  document,
} as const;
