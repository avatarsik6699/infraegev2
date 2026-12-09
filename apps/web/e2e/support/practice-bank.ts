import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export type E2ePracticeBank = {
  tasks: {
    task: {
      id: string;
      title: string;
      hint: unknown[];
      explanation: unknown[];
      catalog_visible: boolean;
      archived: boolean;
      exam_numbers: number[];
      difficulty: number;
      sources: { kind: string; is_public: boolean }[];
      checker: { answer_variants: string[] };
    };
  }[];
};

const BANK_PATH = fileURLToPath(
  new URL("../../../../content/practice-bank/bank.json", import.meta.url),
);

let cachedBank: E2ePracticeBank | undefined;

export function readPracticeBank(): E2ePracticeBank {
  if (!cachedBank) {
    cachedBank = JSON.parse(readFileSync(BANK_PATH, "utf8")) as E2ePracticeBank;
  }
  return cachedBank;
}
