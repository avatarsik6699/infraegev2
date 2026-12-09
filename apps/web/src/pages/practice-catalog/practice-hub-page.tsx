import { useRouter } from "@tanstack/react-router";
import {
  practiceCatalog,
  type PracticeCatalogTypes,
  type PracticeHub,
} from "~/entities/practice-task";
import { examPlan, topicCatalog } from "~/entities/topic-catalog";
import { ActionLink } from "~/shared/components/action-link";
import { Button } from "~/shared/components/button";
import { EmptyState } from "~/shared/components/empty-state";
import { PageContainer } from "~/shared/components/page-container";
import { PageHead } from "~/shared/components/page-head";
import { ShareLink } from "~/shared/components/share-link";
import { Typography } from "~/shared/components/typography";
import { PublicFooter } from "~/widgets/public-footer";
import { PublicHeader } from "~/widgets/public-header";
import type { getPracticeCatalog } from "./api/get-practice-catalog";
import { PracticeHubNav } from "./components/practice-hub-nav";
import { PracticeHubPagination } from "./components/practice-hub-pagination";
import { PracticeTaskList } from "./components/practice-task-list";
import styles from "./practice-hub-page.module.css";

type Props = {
  hub: PracticeHub;
  pageNumber: number;
  result: Awaited<ReturnType<typeof getPracticeCatalog>>;
};

export const PracticeHubPage: React.FC<Props> = (props) => {
  const router = useRouter();
  const taskLabel = topicCatalog.formatTaskNumbers(props.hub.taskNumbers);
  const catalogEntry = topicCatalog.entries.find(
    (entry) => entry.id === props.hub.examTopicId,
  );
  const singleLevel =
    props.hub.taskNumbers.length === 1
      ? examPlan.level(props.hub.taskNumbers[0])
      : null;
  const search: PracticeCatalogTypes.Search = {
    topics: [props.hub.topicId],
    page: props.pageNumber > 1 ? props.pageNumber : undefined,
  };
  const page = props.result.status === "ready" ? props.result.page : null;

  return (
    <div className={styles.page}>
      <PublicHeader activeSection="practice" />
      <main id="main-content" className={styles.mainFrame}>
        <PageHead
          title={`${taskLabel} ЕГЭ: ${props.hub.title}`}
          lead={props.hub.summary}
        />
        <PageContainer component="div" className={styles.main}>
          <div className={styles.metaBar}>
            <div className={styles.metaLeft}>
              <ActionLink to="/practice" presentation="navigation">
                ← Все задачи практики
              </ActionLink>
              {singleLevel ? (
                <span className={styles.level}>
                  <i className={styles.levelDot} data-level={singleLevel} />
                  {`${examPlan.levelTitles[singleLevel]} уровень · ≈ ${String(examPlan.minutes(props.hub.taskNumbers[0]))} мин`}
                </span>
              ) : (
                <span>базовый, повышенный, высокий</span>
              )}
            </div>
            <div className={styles.metaActions}>
              {catalogEntry?.status === "published" ? (
                <ActionLink
                  to="/ege/$slug/$subtopic"
                  params={{
                    slug: catalogEntry.routeSlug,
                    subtopic: catalogEntry.firstSubtopic,
                  }}
                  presentation="button"
                  hierarchy="secondary"
                >
                  Теория по теме
                </ActionLink>
              ) : null}
              <ActionLink
                to={practiceCatalog.href({ topics: [props.hub.topicId] })}
                presentation="button"
                hierarchy="quiet"
              >
                Открыть с фильтрами
              </ActionLink>
              <ShareLink
                path={props.hub.path}
                title={`${taskLabel} ЕГЭ: ${props.hub.title}`}
              />
            </div>
          </div>

          {props.result.status === "unavailable" ? (
            <section className={styles.listWrap} role="alert">
              <div className={styles.empty}>
                <EmptyState
                  title="Не удалось загрузить задачи"
                  description="Попробуйте обновить страницу немного позже."
                  action={
                    <Button
                      hierarchy="secondary"
                      onClick={() => {
                        void router.invalidate();
                      }}
                    >
                      Повторить загрузку
                    </Button>
                  }
                />
              </div>
            </section>
          ) : null}

          {props.result.status !== "unavailable" && page ? (
            <>
              <section
                className={styles.listWrap}
                aria-label={`Задачи ${taskLabel}`}
                data-practice-hub={props.hub.topicId}
              >
                <div className={styles.listHead}>
                  <Typography.Text variant="caption">
                    {`Доступно ${practiceCatalog.countLabel(page.total)}`}
                  </Typography.Text>
                </div>
                {page.tasks.length > 0 ? (
                  <PracticeTaskList
                    tasks={page.tasks}
                    search={search}
                    skills={props.result.facets?.skills ?? []}
                    topics={props.result.facets?.topics}
                  />
                ) : (
                  <div className={styles.empty}>
                    <EmptyState
                      title="Задачи этого номера пока пополняются"
                      description="Откройте теорию по теме с встроенными учебными задачами или перейдите в общий банк практики."
                      action={
                        <ActionLink
                          to="/practice"
                          presentation="button"
                          hierarchy="primary"
                        >
                          Весь банк практики
                        </ActionLink>
                      }
                    />
                  </div>
                )}
              </section>
              <PracticeHubPagination
                param={props.hub.param}
                current={page.page}
                total={page.total}
                limit={page.limit ?? 30}
              />
            </>
          ) : null}

          <PracticeHubNav currentParam={props.hub.param} />
        </PageContainer>
      </main>
      <PublicFooter />
    </div>
  );
};
