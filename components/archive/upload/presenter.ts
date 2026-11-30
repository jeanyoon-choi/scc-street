import type { Work } from "../model";

// The choice in the work list that opens the title field.
export const NEW_WORK = "+";

// What the work list shows as chosen: a work the member still has, the title
// field when they have none or asked for it, or nothing yet.
export function resolveChoice(mine: readonly Work[], choice: string): string {
  if (mine.some((work) => work.id === choice)) return choice;
  if (mine.length === 0 || choice === NEW_WORK) return NEW_WORK;
  return "";
}

// One picked file's row in the sheet. `waiting` is a photo without a position.
export type Item = {
  key: string;
  label: string;
  state: "working" | "waiting" | "done" | "failed";
  message: string;
};

export type Outcome = Pick<Item, "state" | "message">;

export const outcomes = {
  working: { state: "working", message: "올리는 중" },
  waiting: { state: "waiting", message: "위치 없음" },
  done: { state: "done", message: "올렸습니다" },
  discarded: { state: "failed", message: "넣지 않음" },
  failed: (message: string): Outcome => ({ state: "failed", message }),
} as const satisfies Record<string, Outcome | ((message: string) => Outcome)>;

// `stamp` keeps keys apart between batches picked in the same sheet.
export function startBatch(labels: readonly string[], stamp: number): Item[] {
  return labels.map((label, index) => ({
    key: `${stamp}-${index}`,
    label,
    ...outcomes.working,
  }));
}

export function settle(
  items: readonly Item[],
  key: string,
  outcome: Outcome,
): Item[] {
  return items.map((item) => (item.key === key ? { ...item, ...outcome } : item));
}
