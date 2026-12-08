import { useEffect, useState } from "react";
import { apiClient } from "~/shared/api";
import {
  practiceProgress,
  PracticeProgressStoreProvider,
} from "./model/practice-progress";

type ServerProgressRecord = {
  context_kind: string;
  task_id: string;
  solution_revision: number;
  exam_numbers?: readonly number[];
};

type ServerProgressState =
  | { status: "loading" }
  | { status: "ready"; results: readonly ServerProgressRecord[] }
  | { status: "error" };

export const PracticeProgressProvider: React.FC<
  React.PropsWithChildren<{
    accountId?: string;
    serverProgress?: ServerProgressState;
  }>
> = (props) => {
  const [store] = useState(() => practiceProgress.create(props.accountId));

  useEffect(
    function syncExternalPracticeProgressFx() {
      if (!props.accountId) {
        store.getState().setHydrated();
        return;
      }
      if (!props.serverProgress) return;
      if (props.serverProgress.status === "ready") {
        store.getState().replaceFromServer(props.serverProgress.results);
      } else if (props.serverProgress.status === "error") {
        store.getState().setUnavailable();
      }
    },
    [props.accountId, props.serverProgress, store],
  );

  useEffect(
    function loadStandalonePracticeProgressFx() {
      if (!props.accountId || props.serverProgress) return;
      let active = true;
      void apiClient
        .GET("/api/progress")
        .then(({ data, response }) => {
          if (!active) return;
          if (response.ok && data)
            store.getState().replaceFromServer(data.results);
          else store.getState().setUnavailable();
        })
        .catch(() => {
          if (active) store.getState().setUnavailable();
        });
      return () => {
        active = false;
      };
    },
    [props.accountId, props.serverProgress, store],
  );

  return (
    <PracticeProgressStoreProvider store={store}>
      {props.children}
    </PracticeProgressStoreProvider>
  );
};
