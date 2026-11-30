// What this device keeps between visits: the shared passcode and the name.

const PREFIX = "scc-street:";

export function recall(key: "passcode" | "name"): string {
  try {
    return window.localStorage.getItem(PREFIX + key) ?? "";
  } catch {
    return "";
  }
}

export function remember(key: "passcode" | "name", value: string): void {
  try {
    window.localStorage.setItem(PREFIX + key, value);
  } catch {
    // Private windows may refuse storage; the fields still work for this visit.
  }
}
