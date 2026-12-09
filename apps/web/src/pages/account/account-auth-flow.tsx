import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  accountApi,
  safeReturnTo,
  useAccountSession,
  type Provider,
} from "~/features/account";
import { ApiError } from "~/shared/api";
import { ActionLink } from "~/shared/components/action-link";
import { MascotScene } from "~/shared/components/mascot-scene";
import { PageContainer } from "~/shared/components/page-container";
import { Typography } from "~/shared/components/typography";
import { cssUtils } from "~/shared/lib/css-utils";
import { PublicFooter } from "~/widgets/public-footer";
import { PublicHeader } from "~/widgets/public-header";
import { AccountForm } from "./account-form";
import { accountPageHelpers } from "./account-page.helpers";
import styles from "./account-page.module.css";
import { accountPageSubmit, type AccountAuthMode } from "./account-page.submit";
import type { AccountPageTypes } from "./account-page.types";
import { DeliverySent } from "./delivery-sent";
import { mailCooldown } from "./model/mail-cooldown";
import type { AuthError } from "./model/recent-auth";
import { ProviderLinks } from "./provider-links";

type AccountAuthFlowProps = {
  mode: AccountAuthMode;
  returnTo?: string;
  token?: string;
  enabledProviders?: readonly Provider[];
  authError?: AuthError;
};

const TITLES: Record<AccountAuthMode, string> = {
  "sign-in": "Войти",
  register: "Создать аккаунт",
  "provider-consent": "Создать аккаунт",
  verify: "Подтвердить почту",
  recovery: "Восстановить пароль",
  "new-password": "Новый пароль",
};

export const AccountAuthFlow: React.FC<AccountAuthFlowProps> = (props) => {
  const session = useAccountSession();
  const refreshSession = session.refresh;
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{
    message: string;
    tone: "success" | "info";
  } | null>(null);
  // Change 227: a return from VK ID or Яндекс ID that did not sign in says why
  const [error, setError] = useState<string | null>(
    props.mode === "sign-in" && props.authError
      ? accountPageHelpers.authErrorMessage(props.authError, "sign-in")
      : null,
  );
  const [delivery, setDelivery] = useState<{
    purpose: AccountPageTypes.DeliveryPurpose;
    email: string;
  } | null>(null);
  const [invalidResetToken, setInvalidResetToken] = useState(false);
  const [formCooldown, setFormCooldown] = useState(0);
  const [pendingProvider, setPendingProvider] = useState<string | null>(null);
  const destination = safeReturnTo(props.returnTo);

  useEffect(
    function pendingProviderFx() {
      if (props.mode !== "provider-consent") return;
      let active = true;
      void accountApi.pendingProvider().then((provider) => {
        if (!active) return;
        if (provider) setPendingProvider(provider);
        else setError(accountPageSubmit.PROVIDER_STEP_EXPIRED);
      });
      return () => {
        active = false;
      };
    },
    [props.mode],
  );

  useEffect(
    function formCooldownFx() {
      if (props.mode !== "register" && props.mode !== "recovery") return;
      const purpose = props.mode === "register" ? "verification" : "recovery";
      const update = () => setFormCooldown(mailCooldown.remaining(purpose));
      update();
      const timer = setInterval(update, 1000);
      return () => clearInterval(timer);
    },
    [props.mode],
  );

  useEffect(
    function verifyEmailFx() {
      if (props.mode !== "verify" || !props.token) return;
      let active = true;
      void accountApi.verifyEmail(props.token).then(
        async () => {
          if (!active) return;
          await refreshSession();
          if (active)
            setNotice({ message: "Почта подтверждена.", tone: "success" });
        },
        (reason) => {
          if (!active) return;
          if (reason instanceof ApiError && reason.status === 503) {
            setError(
              "Не удалось подтвердить почту. Попробуйте открыть ссылку позже.",
            );
            return;
          }
          setError("Ссылка недействительна или устарела. Запросите новую.");
        },
      );
      return () => {
        active = false;
      };
    },
    [props.mode, props.token, refreshSession],
  );

  const submit = async (
    submittedMode: AccountPageTypes.Mode,
    event: Parameters<NonNullable<React.ComponentProps<"form">["onSubmit"]>>[0],
  ) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    setNotice(null);
    const outcome = await accountPageSubmit.submitAuthForm({
      submittedMode,
      data: new FormData(event.currentTarget),
      destination,
      formCooldown,
      token: props.token,
      refreshSession: session.refresh,
      navigateTo: async (to, replace) => {
        await navigate({ to, replace });
      },
      navigateToSignIn: async (returnTo) => {
        await navigate({ to: "/sign-in", search: { returnTo }, replace: true });
      },
    });
    if (outcome.kind === "delivery") {
      setDelivery({ purpose: outcome.purpose, email: outcome.email });
    } else if (outcome.kind === "error") {
      if (outcome.invalidResetToken) setInvalidResetToken(true);
      setError(outcome.message);
    }
    setPending(false);
  };

  const resend = async (): Promise<boolean> => {
    if (!delivery) return false;
    setPending(true);
    setError(null);
    const outcome = await accountPageSubmit.resendDeliveryMail(
      delivery.purpose,
      delivery.email,
      destination,
    );
    setPending(false);
    if (outcome.kind === "sent") {
      setNotice({ message: outcome.notice, tone: "info" });
      return true;
    }
    setError(outcome.message);
    return outcome.rateLimited;
  };

  const showForm =
    !delivery &&
    props.mode !== "verify" &&
    !(props.mode === "provider-consent" && !pendingProvider);

  const mascotScene =
    props.mode === "register" ||
    props.mode === "provider-consent" ||
    props.mode === "verify"
      ? "register"
      : "sign-in";

  return (
    <div className={styles.page} data-auth-page={true}>
      <PublicHeader />
      <PageContainer className={styles.main} data-auth={true}>
        <section
          className={styles.panel}
          data-auth-surface={true}
          aria-labelledby="account-title"
        >
          <header className={styles.intro}>
            <Typography.Title order={1} id="account-title">
              {TITLES[props.mode]}
            </Typography.Title>
            {props.mode === "sign-in" ? (
              <Typography.Text tone="muted">
                Прогресс будет сохраняться в аккаунте.
              </Typography.Text>
            ) : null}
            {props.mode === "provider-consent" && pendingProvider ? (
              <Typography.Text tone="muted">
                Вход через{" "}
                {accountPageHelpers.providerLabels[pendingProvider] ??
                  pendingProvider}{" "}
                подтверждён. Осталось дать согласие на обработку данных.
              </Typography.Text>
            ) : null}
          </header>
          {notice ? (
            <Typography.Text
              className={cssUtils.cx(styles.notice, styles.feedbackMessage)}
              data-feedback-tone={notice.tone}
              role="status"
            >
              {notice.tone === "success" ? (
                <CircleCheck aria-hidden="true" size={18} strokeWidth={1.75} />
              ) : (
                <Info aria-hidden="true" size={18} strokeWidth={1.75} />
              )}
              <span>{notice.message}</span>
            </Typography.Text>
          ) : null}
          {error ? (
            <Typography.Text
              className={cssUtils.cx(styles.error, styles.feedbackMessage)}
              role="alert"
            >
              <CircleAlert aria-hidden="true" size={18} strokeWidth={1.75} />
              <span>{error}</span>
            </Typography.Text>
          ) : null}
          {props.mode === "verify" && props.token ? (
            // Change 230: a wrapper of its own, or the auth surface's flex
            // `.secondary` outranks the hiding and shows it after hydration
            <div className={styles.noScriptOnly}>
              <div className={styles.secondary}>
                <Typography.Text>
                  Для подтверждения почты включите JavaScript и откройте эту
                  ссылку снова.
                </Typography.Text>
                <ActionLink to="/register">Вернуться к регистрации</ActionLink>
              </div>
            </div>
          ) : null}
          {delivery ? (
            <DeliverySent
              purpose={delivery.purpose}
              email={delivery.email}
              pending={pending}
              onResend={resend}
              onChangeEmail={() => {
                setDelivery(null);
                setNotice(null);
                setError(null);
              }}
            />
          ) : null}
          {props.mode === "provider-consent" &&
          error === accountPageSubmit.PROVIDER_STEP_EXPIRED ? (
            <ActionLink to="/register">Начать заново</ActionLink>
          ) : null}
          {showForm ? (
            <AccountForm
              mode={invalidResetToken ? "recovery" : props.mode}
              token={props.token}
              pending={pending}
              cooldown={formCooldown}
              onSubmit={submit}
            />
          ) : null}
          {props.mode === "verify" && props.token && notice ? (
            <ActionLink to={session.account ? "/account" : "/sign-in"}>
              {session.account ? "Вернуться к аккаунту" : "Войти"}
            </ActionLink>
          ) : null}
          {props.mode === "verify" && props.token && error ? (
            <ActionLink to="/register">Начать регистрацию заново</ActionLink>
          ) : null}
          {props.mode === "sign-in" ? (
            <div className={styles.secondary}>
              <ActionLink
                presentation="inline"
                icon="none"
                to="/register"
                search={{ returnTo: destination }}
                rel="nofollow"
              >
                Создать аккаунт
              </ActionLink>
              <ActionLink
                presentation="inline"
                icon="none"
                to="/password-reset"
                search={{ token: undefined, returnTo: destination }}
                rel="nofollow"
              >
                Не помню пароль
              </ActionLink>
            </div>
          ) : null}
          {props.mode === "sign-in" || props.mode === "register" ? (
            <ProviderLinks
              mode={props.mode}
              returnTo={destination}
              enabledProviders={props.enabledProviders ?? []}
            />
          ) : null}
        </section>
        <MascotScene scene={mascotScene} className={styles.authIllustration} />
      </PageContainer>
      <PublicFooter />
    </div>
  );
};
