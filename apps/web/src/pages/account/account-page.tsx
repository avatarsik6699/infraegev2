import { PageContainer } from "~/shared/components/page-container";
import { PublicFooter } from "~/widgets/public-footer";
import { PublicHeader } from "~/widgets/public-header";
import { AccountAuthFlow } from "./account-auth-flow";
import styles from "./account-page.module.css";
import type { AccountPageTypes } from "./account-page.types";
import { AccountProfile } from "./account-profile";

export const AccountPage: React.FC<AccountPageTypes.Props> = (props) => {
  if (props.mode === "profile") {
    return (
      <div className={styles.page}>
        <PublicHeader />
        <PageContainer className={styles.main} data-profile={true}>
          <section className={styles.panel} aria-label="Аккаунт">
            <AccountProfile
              practiceSummary={props.practiceSummary ?? null}
              topicSummary={props.topicSummary ?? null}
              enabledProviders={props.enabledProviders ?? []}
              billing={props.billing}
              tab={props.tab}
              resume={props.resume}
              authError={props.authError}
            />
          </section>
        </PageContainer>
        <PublicFooter />
      </div>
    );
  }

  return (
    <AccountAuthFlow
      mode={props.mode}
      returnTo={props.returnTo}
      token={props.token}
      enabledProviders={props.enabledProviders}
      authError={props.authError}
    />
  );
};
