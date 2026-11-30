"use client";

import { useState } from "react";
import type { Photo } from "../model";
import {
  prepare,
  reasonOf,
  uploadPhoto,
  type Position,
  type Prepared,
  type Uploader,
} from "../transport";
import { inPool } from "./pool";
import { outcomes, settle, startBatch, type Item, type Outcome } from "./presenter";

// How many photos are shrunk and sent at the same time.
const AT_ONCE = 3;

// A photo that carried no position and waits for the member to name a place.
type Waiting = { key: string; prepared: Prepared };

const now = () => Date.now();

// One sheet's uploads: picked files go up a few at a time; those without a
// position wait until `placeAt` gives them one or `discard` drops them.
export function useUpload(
  uploader: Uploader | null,
  onUploaded: (photo: Photo) => void,
) {
  const [items, setItems] = useState<Item[]>([]);
  const [waiting, setWaiting] = useState<Waiting[]>([]);
  const [busy, setBusy] = useState(false);

  const mark = (key: string, outcome: Outcome) =>
    setItems((current) => settle(current, key, outcome));

  async function sendOne(
    key: string,
    prepared: Prepared,
    position: Position,
    as: Uploader,
  ): Promise<boolean> {
    try {
      onUploaded(await uploadPhoto(prepared, position, as));
      mark(key, outcomes.done);
      return true;
    } catch (error) {
      mark(key, outcomes.failed(reasonOf(error, "올리지 못했습니다.")));
      return false;
    }
  }

  async function upload(files: File[]) {
    if (files.length === 0 || !uploader) return;
    setBusy(true);
    const batch = startBatch(
      files.map((file) => file.name),
      now(),
    );
    setItems(batch);

    const unplaced: Waiting[] = [];
    await inPool(files, AT_ONCE, async (file, index) => {
      const { key } = batch[index];
      try {
        const prepared = await prepare(file);
        if (prepared.position) {
          await sendOne(key, prepared, prepared.position, uploader);
        } else {
          unplaced.push({ key, prepared });
          mark(key, outcomes.waiting);
        }
      } catch (error) {
        mark(key, outcomes.failed(reasonOf(error, "올리지 못했습니다.")));
      }
    });

    setWaiting(unplaced);
    setBusy(false);
  }

  async function placeAt(position: Position) {
    if (!uploader) return;
    setBusy(true);
    const left: Waiting[] = [];
    await inPool(waiting, AT_ONCE, async (item) => {
      mark(item.key, outcomes.working);
      const sent = await sendOne(item.key, item.prepared, position, uploader);
      if (!sent) left.push(item);
    });
    setWaiting(left);
    setBusy(false);
  }

  function discard() {
    for (const item of waiting) mark(item.key, outcomes.discarded);
    setWaiting([]);
  }

  return { items, waitingCount: waiting.length, busy, upload, placeAt, discard };
}
