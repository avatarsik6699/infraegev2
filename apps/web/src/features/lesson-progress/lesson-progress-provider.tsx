import { useEffect, useState } from "react";
import { apiClient } from "~/shared/api";
import type { LessonProgressTypes } from "./lesson-progress.types";
import { LessonProgressStoreProvider } from "./model/lesson-progress-context";
import { createLessonProgressRegistry } from "./model/lesson-progress-registry";

export const LessonProgressProvider: React.FC<
  LessonProgressTypes.ProviderProps
> = (props) => {
  const [store] = useState(() => createLessonProgressRegistry(props.accountId));

  useEffect(
    function syncExternalLessonProgressFx() {
      if (!props.accountId || !props.serverProgress) return;
      if (props.serverProgress.status === "ready") {
        store.getState().replaceFromServer(props.serverProgress.results);
      } else if (props.serverProgress.status === "error") {
        store.getState().setUnavailable();
      }
    },
    [props.accountId, props.serverProgress, store],
  );

  useEffect(
    function loadStandaloneLessonProgressFx() {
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
    <LessonProgressStoreProvider store={store}>
      {props.children}
    </LessonProgressStoreProvider>
  );
};
