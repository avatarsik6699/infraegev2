import { ChevronLeft, ChevronRight } from "lucide-react";
import { practiceHubs } from "~/entities/practice-task";
import { ActionLink } from "~/shared/components/action-link";
import { practicePagination } from "../model/practice-pagination";
import styles from "../practice-hub-page.module.css";

type Props = {
  param: string;
  current: number;
  total: number;
  limit: number;
};

export const PracticeHubPagination: React.FC<Props> = (props) => {
  const totalPages = Math.max(1, Math.ceil(props.total / props.limit));
  if (totalPages <= 1) return null;
  const pages = practicePagination.pages(props.current, totalPages);

  return (
    <nav className={styles.pagination} aria-label="Страницы задач хаба">
      {props.current > 1 ? (
        <ActionLink
          presentation="navigation"
          hierarchy="quiet"
          ariaLabel="Предыдущая страница"
          to={practiceHubs.pageHref(props.param, props.current - 1)}
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </ActionLink>
      ) : null}
      {pages.map((page) => (
        <ActionLink
          key={page}
          presentation="navigation"
          hierarchy="quiet"
          ariaLabel={`Страница ${String(page)}`}
          aria-current={page === props.current ? "page" : undefined}
          to={practiceHubs.pageHref(props.param, page)}
        >
          {page}
        </ActionLink>
      ))}
      {props.current < totalPages ? (
        <ActionLink
          presentation="navigation"
          hierarchy="quiet"
          ariaLabel="Следующая страница"
          to={practiceHubs.pageHref(props.param, props.current + 1)}
        >
          <ChevronRight size={16} aria-hidden="true" />
        </ActionLink>
      ) : null}
    </nav>
  );
};
