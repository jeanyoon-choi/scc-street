// The site's own routes, as the browser calls them.

import type { Artist, Photo, Work } from "../model";
import type { Position, Prepared } from "./prepare";
import { Refusal } from "./refusal";

export type Uploader = { passcode: string; artist: Artist; workId: string };

async function call<T>(
  input: string,
  init: RequestInit,
  passcode: string,
  fallback: string,
): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: { ...init.headers, "x-passcode": encodeURIComponent(passcode) },
  }).catch(() => null);
  const body: (T & { error?: string }) | null = response
    ? await response.json().catch(() => null)
    : null;
  if (!response?.ok || !body) throw new Refusal(body?.error ?? fallback);
  return body;
}

const json = { "content-type": "application/json" };

export async function uploadPhoto(
  prepared: Prepared,
  position: Position,
  uploader: Uploader,
): Promise<Photo> {
  const form = new FormData();
  form.set("file", prepared.blob, "photo.jpg");
  form.set("lat", String(position.lat));
  form.set("lng", String(position.lng));
  form.set("takenAt", prepared.takenAt.toISOString());
  form.set("name", uploader.artist);
  form.set("workId", uploader.workId);

  const { photo } = await call<{ photo: Photo }>(
    "/api/photos",
    { method: "POST", body: form },
    uploader.passcode,
    "올리지 못했습니다.",
  );
  return photo;
}

export async function deletePhoto(id: string, passcode: string): Promise<void> {
  await call<{ id: string }>(
    "/api/photos",
    { method: "DELETE", headers: json, body: JSON.stringify({ id }) },
    passcode,
    "지우지 못했습니다.",
  );
}

export async function addWork(
  artist: Artist,
  title: string,
  passcode: string,
): Promise<Work> {
  const { work } = await call<{ work: Work }>(
    "/api/works",
    { method: "POST", headers: json, body: JSON.stringify({ artist, title }) },
    passcode,
    "작품을 더하지 못했습니다.",
  );
  return work;
}
