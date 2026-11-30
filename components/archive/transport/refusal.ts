// A failure the member can act on. Its message is shown as it is.
export class Refusal extends Error {}

export function reasonOf(error: unknown, fallback: string): string {
  return error instanceof Refusal ? error.message : fallback;
}
