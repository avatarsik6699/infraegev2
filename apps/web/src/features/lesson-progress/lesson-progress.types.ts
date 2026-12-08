export namespace LessonProgressTypes {
  export type Snapshot = {
    outdatedTaskIds?: readonly string[];
    solvedRevisions?: Readonly<Record<string, Readonly<Record<string, true>>>>;
    solvedTaskIds: readonly string[];
  };

  export type Model = Snapshot & {
    clear: () => void;
    markSolved: (taskId: string, solutionRevision?: number) => Snapshot;
  };

  export type Props = {
    hideEmptyStatus?: boolean;
    solved: number;
    total: number;
    masteryThreshold: number;
    headingOrder?: 2 | 3 | 4 | 5 | 6;
    headingId?: string;
  };

  export type ServerProgressRecord = {
    context_kind: string;
    context_id: string;
    task_id: string;
    solution_revision: number;
    exam_numbers?: readonly number[];
  };

  export type ServerProgressState =
    | { status: "loading" }
    | { status: "ready"; results: readonly ServerProgressRecord[] }
    | { status: "error" };

  export type ProviderProps = {
    children: React.ReactNode;
    accountId?: string;
    serverProgress?: ServerProgressState;
  };
}
