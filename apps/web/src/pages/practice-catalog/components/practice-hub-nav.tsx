import { practiceHubs } from "~/entities/practice-task";
import { topicCatalog } from "~/entities/topic-catalog";
import { ActionLink } from "~/shared/components/action-link";
import { Typography } from "~/shared/components/typography";
import styles from "../practice-hub-page.module.css";

type Props = {
  currentParam: string;
};

export const PracticeHubNav: React.FC<Props> = (props) => {
  const allHubs = practiceHubs.all();
  const { previous, next } = practiceHubs.neighbours(props.currentParam);

  return (
    <nav className={styles.hubNav} aria-label="Другие задания ЕГЭ">
      <Typography.Title order={2} className={styles.hubNavTitle}>
        Задачи по другим номерам ЕГЭ
      </Typography.Title>
      <div className={styles.hubNeighbors}>
        {previous ? (
          <ActionLink
            to="/practice/ege-{$number}"
            params={{ number: previous.param }}
            presentation="navigation"
          >
            {`← ${topicCatalog.formatTaskNumbers(previous.taskNumbers)}: ${previous.title}`}
          </ActionLink>
        ) : (
          <span />
        )}
        {next ? (
          <ActionLink
            to="/practice/ege-{$number}"
            params={{ number: next.param }}
            presentation="navigation"
          >
            {`${topicCatalog.formatTaskNumbers(next.taskNumbers)}: ${next.title} →`}
          </ActionLink>
        ) : null}
      </div>
      <ul className={styles.hubGrid}>
        {allHubs.map((hub) => {
          const label =
            hub.taskNumbers.length > 1
              ? `${String(hub.taskNumbers[0])}–${String(hub.taskNumbers.at(-1))}`
              : String(hub.taskNumbers[0]);
          const active = hub.param === props.currentParam;
          return (
            <li key={hub.param}>
              <ActionLink
                to="/practice/ege-{$number}"
                params={{ number: hub.param }}
                presentation="navigation"
                hierarchy="quiet"
                className={styles.hubPill}
                ariaLabel={`${topicCatalog.formatTaskNumbers(hub.taskNumbers)}: ${hub.title}`}
                aria-current={active ? "page" : undefined}
              >
                {label}
              </ActionLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
