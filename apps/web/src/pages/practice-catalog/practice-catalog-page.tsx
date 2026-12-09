import { practiceCatalog } from "~/entities/practice-task";
import { PublicHeader } from "~/widgets/public-header";
import { PublicFooter } from "~/widgets/public-footer";
import { PageContainer } from "~/shared/components/page-container";
import { PageHead } from "~/shared/components/page-head";
import type { PracticeCatalogPageTypes } from "./practice-catalog-page.types";
import { PracticeFilters } from "./components/practice-filters";
import { PracticeResults } from "./components/practice-results";
import styles from "./practice-catalog-page.module.css";

export const PracticeCatalogPage: React.FC<PracticeCatalogPageTypes.Props> = (
  props,
) => {
  return (
    <div className={styles.page}>
      <PublicHeader activeSection="practice" />
      <main id="main-content" className={styles.mainFrame}>
        <PageHead
          title="Практика"
          lead="Более 5 600 задач ЕГЭ-2027 с мгновенной проверкой ответа. Отфильтруйте по номеру, сложности или навыку и решайте без регистрации."
        />
        <PageContainer component="div" className={styles.main}>
          <div className={styles.catalog}>
            <PracticeFilters
              key={practiceCatalog.href(props.search)}
              search={props.search}
              facets={props.result.facets}
            />
            <PracticeResults
              key={`results:${practiceCatalog.href(props.search)}`}
              {...props}
            />
          </div>
        </PageContainer>
      </main>
      <PublicFooter />
    </div>
  );
};
