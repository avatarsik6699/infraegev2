import type { LessonContent } from "~/entities/lesson";
import { Typography } from "~/shared/components/typography";
import { russianCount } from "~/shared/lib/russian-count";
import styles from "../topic-lesson.module.css";

type Props = {
  sections: readonly LessonContent.ConceptOutline[];
  checkpointCount: number;
  mixedTaskCount: number;
  learningOutcomes: readonly string[];
};

const questionForms = [
  "вопрос для самопроверки",
  "вопроса для самопроверки",
  "вопросов для самопроверки",
] as const;

const examTaskForms = [
  "смешанная задача в формате ЕГЭ",
  "смешанные задачи в формате ЕГЭ",
  "смешанных задач в формате ЕГЭ",
] as const;

/**
 * Change 252: public structural preview on a locked «Практика и итог» page.
 * Shows only public metadata (section headings, counts and topic learning
 * outcomes) so learners and search crawlers see what the page covers without
 * exposing any paid prose.
 */
export const PracticePreview: React.FC<Props> = (props) => {
  const hasContents =
    props.sections.length > 0 ||
    props.checkpointCount > 0 ||
    props.mixedTaskCount > 0;
  if (!hasContents && props.learningOutcomes.length === 0) return null;

  return (
    <section
      className={styles.practicePreview}
      aria-labelledby="practice-preview-title"
      data-practice-preview
    >
      <Typography.Title
        order={2}
        id="practice-preview-title"
        className={styles.practicePreviewTitle}
      >
        Что входит в итоговую практику
      </Typography.Title>
      {hasContents ? (
        <ul className={styles.practicePreviewList}>
          {props.sections.map((section) => (
            <li key={section.id}>{section.navLabel}</li>
          ))}
          <li>Итог темы и ключевые правила</li>
          {props.checkpointCount > 0 ? (
            <li>
              Самопроверка —{" "}
              {russianCount.of(props.checkpointCount, questionForms)}
            </li>
          ) : null}
          {props.mixedTaskCount > 0 ? (
            <li>
              Практика — {russianCount.of(props.mixedTaskCount, examTaskForms)}
            </li>
          ) : null}
        </ul>
      ) : null}
      {props.learningOutcomes.length > 0 ? (
        <div className={styles.practicePreviewOutcomes}>
          <Typography.Text className={styles.practicePreviewSubhead}>
            Что закрепляет эта тема
          </Typography.Text>
          <ul className={styles.practicePreviewList}>
            {props.learningOutcomes.map((outcome) => (
              <li key={outcome}>{outcome}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
};
