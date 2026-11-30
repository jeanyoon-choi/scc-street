import "server-only";
import { timingSafeEqual } from "node:crypto";

export function fail(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

function passcodeMatches(request: Request): boolean | null {
  const expected = process.env.UPLOAD_PASSCODE;
  if (!expected) return null;
  const given = request.headers.get("x-passcode") ?? "";
  const a = Buffer.from(decodeURIComponent(given));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Returns the refusal to send, or null when the shared passcode matches.
export function gate(request: Request): Response | null {
  let matches: boolean | null;
  try {
    matches = passcodeMatches(request);
  } catch {
    matches = false;
  }
  if (matches === null) return fail(503, "암호가 서버에 설정되지 않았습니다.");
  if (!matches) return fail(401, "암호가 맞지 않습니다.");
  return null;
}
