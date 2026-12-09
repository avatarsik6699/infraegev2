import { ActionLink } from "~/shared/components/action-link";
import { Typography } from "~/shared/components/typography";
import { russianCount } from "~/shared/lib/russian-count";
import styles from "../pricing-page.module.css";

type Props = {
  freeTopicCount: number;
};

const topicForms = ["тема", "темы", "тем"] as const;

/**
 * Change 255: concise objection-handling FAQ on /pricing in the Clean Textbook
 * register — billing safety, refunds, permanent free scope and receipts.
 */
export const PricingFaq: React.FC<Props> = (props) => (
  <section
    className={styles.faq}
    aria-labelledby="pricing-faq-title"
    data-pricing-faq
  >
    <Typography.Title order={2} id="pricing-faq-title">
      Частые вопросы об оплате
    </Typography.Title>
    <dl className={styles.faqList}>
      <div className={styles.faqItem}>
        <dt className={styles.faqQuestion}>
          Будут ли автоматические списания?
        </dt>
        <dd className={styles.faqAnswer}>
          Нет. Вы платите один раз за 30 или 365 дней, карта не привязывается.
          Если купите ещё раз, новый срок просто добавится к текущему.
        </dd>
      </div>
      <div className={styles.faqItem}>
        <dt className={styles.faqQuestion}>
          Можно ли вернуть деньги, если не подойдёт?
        </dt>
        <dd className={styles.faqAnswer}>
          Да, вернём деньги за неиспользованные дни. Подробности на странице{" "}
          <ActionLink
            presentation="inline"
            icon="none"
            hierarchy="text"
            to="/refund"
          >
            условий возврата
          </ActionLink>
          .
        </dd>
      </div>
      <div className={styles.faqItem}>
        <dt className={styles.faqQuestion}>Что остаётся бесплатным всегда?</dt>
        <dd className={styles.faqAnswer}>
          {`Весь курс Python, первые уроки Excel, ${russianCount.of(props.freeTopicCount, topicForms)} ЕГЭ целиком и весь банк задач с проверкой ответа.`}
        </dd>
      </div>
      <div className={styles.faqItem}>
        <dt className={styles.faqQuestion}>
          Как быстро откроется доступ и придёт ли чек?
        </dt>
        <dd className={styles.faqAnswer}>
          Сразу после оплаты, заниматься можно с телефона и компьютера. Чек
          придёт на почту автоматически.
        </dd>
      </div>
    </dl>
  </section>
);
