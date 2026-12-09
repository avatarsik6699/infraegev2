import { accountApi, safeReturnTo } from "~/features/account";
import { ApiError } from "~/shared/api";
import { accountPageHelpers } from "./account-page.helpers";
import type { AccountPageTypes } from "./account-page.types";
import { mailCooldown } from "./model/mail-cooldown";

export type AccountAuthMode = Exclude<AccountPageTypes.Mode, "profile">;

export type SubmitOutcome =
  | { kind: "done" }
  | {
      kind: "delivery";
      purpose: AccountPageTypes.DeliveryPurpose;
      email: string;
    }
  | { kind: "error"; message: string; invalidResetToken?: boolean };

export type ResendOutcome =
  | { kind: "sent"; notice: string }
  | { kind: "error"; message: string; rateLimited: boolean };

export type SubmitParams = {
  submittedMode: AccountPageTypes.Mode;
  data: FormData;
  destination: string;
  formCooldown: number;
  token?: string;
  refreshSession: () => Promise<void>;
  navigateTo: (path: string, replace?: boolean) => Promise<void>;
  navigateToSignIn: (returnTo: string) => Promise<void>;
};

const PROVIDER_STEP_EXPIRED =
  "Время на подтверждение входа истекло. Войдите через сервис ещё раз.";

function newPasswordError(reason: unknown): {
  message: string;
  invalidResetToken?: boolean;
} {
  if (reason instanceof ApiError && reason.status === 400) {
    return {
      message: "Ссылка недействительна или устарела. Запросите новую.",
      invalidResetToken: true,
    };
  }
  if (reason instanceof ApiError && reason.status === 503) {
    return {
      message: "Сервис временно недоступен. Попробуйте сохранить пароль позже.",
    };
  }
  return {
    message:
      "Не удалось обновить пароль. Проверьте данные и повторите попытку.",
  };
}

function mapSubmitError(
  submittedMode: AccountPageTypes.Mode,
  reason: unknown,
): { message: string; invalidResetToken?: boolean } {
  switch (submittedMode) {
    case "sign-in":
      return { message: accountPageHelpers.signInError(reason) };
    case "new-password":
      return newPasswordError(reason);
    case "register":
      return { message: accountPageHelpers.registrationError(reason) };
    case "provider-consent":
      return {
        message:
          reason instanceof ApiError && reason.status === 404
            ? PROVIDER_STEP_EXPIRED
            : "Не удалось создать аккаунт. Попробуйте ещё раз.",
      };
    case "verify":
    case "recovery":
    case "profile":
      return { message: accountPageHelpers.deliveryError(reason) };
  }
}

async function submitAuthForm(params: SubmitParams): Promise<SubmitOutcome> {
  const email = accountPageHelpers.inputValue(params.data, "email");
  const password = accountPageHelpers.inputValue(params.data, "password");
  if (
    (params.submittedMode === "register" ||
      params.submittedMode === "provider-consent") &&
    params.data.get("privacy_consent") !== "on"
  ) {
    return {
      kind: "error",
      message:
        "Подтвердите согласие на обработку данных, чтобы создать аккаунт.",
    };
  }
  try {
    switch (params.submittedMode) {
      case "sign-in":
        await accountApi.login(email, password);
        await params.refreshSession();
        await params.navigateTo(params.destination);
        return { kind: "done" };
      case "register":
        if (params.formCooldown > 0) {
          return {
            kind: "error",
            message: `Подождите ${params.formCooldown} с перед повторной отправкой письма.`,
          };
        }
        await accountApi.register(email, password);
        mailCooldown.markSent("verification");
        return { kind: "delivery", purpose: "verification", email };
      case "provider-consent": {
        const returnTo = await accountApi.registerWithProvider();
        await params.refreshSession();
        await params.navigateTo(safeReturnTo(returnTo), true);
        return { kind: "done" };
      }
      case "verify":
        await accountApi.requestVerification(email);
        return { kind: "delivery", purpose: "verification", email };
      case "recovery":
        if (params.formCooldown > 0) {
          return {
            kind: "error",
            message: `Подождите ${params.formCooldown} с перед повторной отправкой письма.`,
          };
        }
        await accountApi.requestPasswordReset(email, params.destination);
        mailCooldown.markSent("recovery");
        return { kind: "delivery", purpose: "recovery", email };
      case "new-password":
        if (!params.token) return { kind: "done" };
        await accountApi.confirmPasswordReset(params.token, password);
        await params.navigateToSignIn(params.destination);
        return { kind: "done" };
      case "profile":
        return { kind: "done" };
    }
  } catch (reason) {
    const mapped = mapSubmitError(params.submittedMode, reason);
    return {
      kind: "error",
      message: mapped.message,
      invalidResetToken: mapped.invalidResetToken,
    };
  }
}

async function resendDeliveryMail(
  purpose: AccountPageTypes.DeliveryPurpose,
  email: string,
  destination: string,
): Promise<ResendOutcome> {
  try {
    if (purpose === "verification") {
      await accountApi.requestVerification(email);
    } else {
      await accountApi.requestPasswordReset(email, destination);
    }
    mailCooldown.markSent(purpose);
    return {
      kind: "sent",
      notice:
        "Запрос отправлен. Если отправка возможна, проверьте почту и папку «Спам».",
    };
  } catch (reason) {
    const rateLimited = reason instanceof ApiError && reason.status === 429;
    if (rateLimited) mailCooldown.markSent(purpose);
    return {
      kind: "error",
      message: accountPageHelpers.deliveryError(reason),
      rateLimited,
    };
  }
}

export const accountPageSubmit = {
  PROVIDER_STEP_EXPIRED,
  submitAuthForm,
  resendDeliveryMail,
};
