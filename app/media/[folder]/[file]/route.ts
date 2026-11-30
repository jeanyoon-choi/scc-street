import { readMedia, readR2Config } from "@/components/archive/server";

// Stored photos never change, so the browser and the host's cache keep them
// for a year; a photo is read from the bucket once per cache, not per view.
const KEEP = "public, max-age=31536000, s-maxage=31536000, immutable";

const missing = () =>
  new Response(null, { status: 404, headers: { "cache-control": "no-store" } });

export async function GET(
  _request: Request,
  context: RouteContext<"/media/[folder]/[file]">,
): Promise<Response> {
  const config = readR2Config();
  if (!config) return missing();

  const { folder, file } = await context.params;
  try {
    const bytes = await readMedia(config, folder, file);
    if (!bytes) return missing();
    return new Response(Buffer.from(bytes), {
      headers: {
        "content-type": "image/webp",
        "content-length": String(bytes.length),
        "cache-control": KEEP,
      },
    });
  } catch (error) {
    console.error("R2 read failed", error);
    return new Response(null, {
      status: 502,
      headers: { "cache-control": "no-store" },
    });
  }
}
