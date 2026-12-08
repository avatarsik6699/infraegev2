import { useEffect, useState } from "react";
import { AccountSessionProvider, useAccountSession } from "~/features/account";
import { PracticeProgressProvider } from "~/features/practice-progress";
import {
  LessonProgressProvider,
  type LessonProgressTypes,
} from "~/features/lesson-progress";
import { apiClient } from "~/shared/api";
import { AppNavigationProgress } from "./components/navigation-progress";
import type { AppProvidersTypes } from "./app-providers.types";

export const AppProviders: React.FC<AppProvidersTypes.Props> = (props) => (
  <AccountSessionProvider>
    <AccountScopedProviders>{props.children}</AccountScopedProviders>
  </AccountSessionProvider>
);

type AccountProgressEntry = {
  accountId: string;
  state: LessonProgressTypes.ServerProgressState;
};

const LOADING_PROGRESS: LessonProgressTypes.ServerProgressState = {
  status: "loading",
};

const resolveServerProgress = (
  accountId: string | undefined,
  entry: AccountProgressEntry | null,
): LessonProgressTypes.ServerProgressState | undefined => {
  if (!accountId) return undefined;
  return entry?.accountId === accountId ? entry.state : LOADING_PROGRESS;
};

const AccountScopedProviders: React.FC<AppProvidersTypes.Props> = (props) => {
  const session = useAccountSession();
  const accountId = session.account?.id;
  const ownerKey = accountId ?? "guest";
  const [entry, setEntry] = useState<AccountProgressEntry | null>(null);

  useEffect(
    function loadAccountProgressFx() {
      if (!accountId) return;
      let active = true;
      void apiClient
        .GET("/api/progress")
        .then(({ data, response }) => {
          if (!active) return;
          if (response.ok && data) {
            setEntry({
              accountId,
              state: { status: "ready", results: data.results },
            });
          } else {
            setEntry({ accountId, state: { status: "error" } });
          }
        })
        .catch(() => {
          if (active) setEntry({ accountId, state: { status: "error" } });
        });
      return () => {
        active = false;
      };
    },
    [accountId],
  );

  const serverProgress = resolveServerProgress(accountId, entry);

  return (
    <LessonProgressProvider
      key={`lesson:${ownerKey}`}
      accountId={accountId}
      serverProgress={serverProgress}
    >
      <AppNavigationProgress />
      <PracticeProgressProvider
        key={`practice:${ownerKey}`}
        accountId={accountId}
        serverProgress={serverProgress}
      >
        {props.children}
      </PracticeProgressProvider>
    </LessonProgressProvider>
  );
};
