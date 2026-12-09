import { PracticeDifficulty, type PracticeHub } from "~/entities/practice-task";
import { topicCatalog } from "~/entities/topic-catalog";
import { ActionLink } from "~/shared/components/action-link";
import { Typography } from "~/shared/components/typography";
import styles from "../practice-task-page.module.css";

type RelatedTask = {
  readonly id: string;
  readonly title: string;
  readonly excerpt: string;
  readonly difficulty: number;
};

type Props = {
  tasks: readonly RelatedTask[];
  hub?: PracticeHub;
};

export const RelatedPracticeTasks: React.FC<Props> = (props) => {
  if (props.tasks.length === 0) return null;
  const hubLabel = props.hub
    ? topicCatalog.formatTaskNumbers(props.hub.taskNumbers)
    : undefined;

  return (
    <section
      className={styles.related}
      aria-labelledby="related-tasks-title"
      data-related-tasks
    >
      <div className={styles.relatedHead}>
        <Typography.Title
          order={2}
          id="related-tasks-title"
          className={styles.relatedTitle}
        >
          Похожие задачи
        </Typography.Title>
        {props.hub && hubLabel ? (
          <ActionLink
            to="/practice/ege-{$number}"
            params={{ number: props.hub.param }}
          >
            {`Все задачи (${hubLabel})`}
          </ActionLink>
        ) : null}
      </div>
      <ul className={styles.relatedList}>
        {props.tasks.map((item) => (
          <li key={item.id} className={styles.relatedItem}>
            <div className={styles.relatedRowHead}>
              <ActionLink
                to="/practice/$taskId"
                params={{ taskId: item.id }}
                className={styles.relatedLink}
              >
                {item.title}
              </ActionLink>
              <PracticeDifficulty level={item.difficulty} />
            </div>
            {item.excerpt ? (
              <Typography.Text className={styles.relatedExcerpt}>
                {item.excerpt}
              </Typography.Text>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
};
