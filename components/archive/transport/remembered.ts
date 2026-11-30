// What this device keeps between visits: the shared passcode, who is
// uploading, and the work they last uploaded for.

const PREFIX = "scc-street:";

type Key = "passcode" | "artist" | "work";

export function recall(key: Key): string {
  try {
    return window.localStorage.getItem(PREFIX + key) ?? "";
  } catch {
    return "";
  }
}

export function remember(key: Key, value: string): void {
  try {
    window.localStorage.setItem(PREFIX + key, value);
  } catch {
    // Private windows may refuse storage; the fields still work for this visit.
  }
}
