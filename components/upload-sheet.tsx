"use client";

import { useRef, useState } from "react";
import { ARTISTS, isArtist, type Artist } from "@/lib/artists";
import { findPlaces, type FoundPlace } from "@/lib/kakao";
import type { Photo } from "@/lib/photo-key";
import {
  prepare,
  PrepareError,
  type Position,
  type Prepared,
} from "@/lib/prepare";
import { recall, remember } from "@/lib/remembered";
import type { Work } from "@/lib/works";
import styles from "./archive.module.css";

type Item = {
  key: string;
  label: string;
  state: "working" | "waiting" | "done" | "failed";
  message: string;
};

type Outcome = Pick<Item, "state" | "message">;

// A photo that carried no position and waits for the member to name a place.
type Waiting = { key: string; prepared: Prepared };

type Uploader = { passcode: string; artist: Artist; workId: string };

type Props = {
  appKey: string;
  works: Work[];
  onWorkAdded: (work: Work) => void;
  onUploaded: (photo: Photo) => void;
  onClose: () => void;
};

// The choice in the work list that opens the title field.
const NEW_WORK = "+";

async function send(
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

  const response = await fetch("/api/photos", {
    method: "POST",
    headers: { "x-passcode": encodeURIComponent(uploader.passcode) },
    body: form,
  });
  const body: { photo?: Photo; error?: string } | null = await response
    .json()
    .catch(() => null);
  if (!response.ok || !body?.photo) {
    throw new PrepareError(body?.error ?? "올리지 못했습니다.");
  }
  return body.photo;
}

// One row per picked file; the time keeps keys apart between batches.
function startBatch(files: File[]): Item[] {
  const batch = Date.now();
  return files.map((file, index) => ({
    key: `${batch}-${index}`,
    label: file.name,
    state: "working",
    message: "올리는 중",
  }));
}

function failure(error: unknown): Outcome {
  return {
    state: "failed",
    message:
      error instanceof PrepareError ? error.message : "올리지 못했습니다.",
  };
}

function recalledArtist(): Artist | "" {
  const stored = recall("artist");
  return isArtist(stored) ? stored : "";
}

export function UploadSheet({
  appKey,
  works,
  onWorkAdded,
  onUploaded,
  onClose,
}: Props) {
  const picker = useRef<HTMLInputElement>(null);
  const [passcode, setPasscode] = useState(() => recall("passcode"));
  const [artist, setArtist] = useState<Artist | "">(recalledArtist);
  const [introduced, setIntroduced] = useState(
    () => recall("passcode") !== "" && recalledArtist() !== "",
  );
  const [choice, setChoice] = useState(() => recall("work"));
  const [title, setTitle] = useState("");
  const [workNote, setWorkNote] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [waiting, setWaiting] = useState<Waiting[]>([]);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<FoundPlace[]>([]);
  const [searchNote, setSearchNote] = useState("");

  const mine = works.filter((work) => work.artist === artist);
  // With no work yet, the title field is the only thing to show.
  const selected = mine.some((work) => work.id === choice)
    ? choice
    : mine.length === 0 || choice === NEW_WORK
      ? NEW_WORK
      : "";
  const uploader: Uploader | null =
    artist && selected && selected !== NEW_WORK
      ? { passcode, artist, workId: selected }
      : null;

  function settle(key: string, outcome: Outcome) {
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...outcome } : item)),
    );
  }

  function introduce() {
    remember("passcode", passcode);
    remember("artist", artist);
    setIntroduced(true);
  }

  function chooseWork(value: string) {
    setChoice(value);
    setWorkNote("");
    if (value !== NEW_WORK) remember("work", value);
  }

  async function addWork() {
    const text = title.trim();
    if (!text || !artist) return;
    setBusy(true);
    setWorkNote("");
    const response = await fetch("/api/works", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-passcode": encodeURIComponent(passcode),
      },
      body: JSON.stringify({ artist, title: text }),
    }).catch(() => null);
    const body: { work?: Work; error?: string } | null = response
      ? await response.json().catch(() => null)
      : null;
    setBusy(false);

    if (!response?.ok || !body?.work) {
      setWorkNote(body?.error ?? "작품을 더하지 못했습니다.");
      return;
    }
    onWorkAdded(body.work);
    setChoice(body.work.id);
    remember("work", body.work.id);
    setTitle("");
  }

  async function upload(files: File[]) {
    if (files.length === 0 || !uploader) return;
    setBusy(true);
    const batch = startBatch(files);
    setItems(batch);

    const unplaced: Waiting[] = [];
    for (const [index, file] of files.entries()) {
      const key = batch[index].key;
      try {
        const prepared = await prepare(file);
        if (prepared.position) {
          onUploaded(await send(prepared, prepared.position, uploader));
          settle(key, { state: "done", message: "올렸습니다" });
        } else {
          unplaced.push({ key, prepared });
          settle(key, { state: "waiting", message: "위치 없음" });
        }
      } catch (error) {
        settle(key, failure(error));
      }
    }

    setWaiting(unplaced);
    setPlaces([]);
    setSearchNote("");
    setBusy(false);
  }

  async function search() {
    const text = query.trim();
    if (!text) return;
    setBusy(true);
    setSearchNote("");
    try {
      const found = await findPlaces(appKey, text);
      setPlaces(found);
      if (found.length === 0) setSearchNote("찾은 곳이 없습니다.");
    } catch {
      setPlaces([]);
      setSearchNote("주소를 찾지 못했습니다.");
    }
    setBusy(false);
  }

  async function placeAt(place: FoundPlace) {
    if (!uploader) return;
    setBusy(true);
    const left: Waiting[] = [];
    for (const item of waiting) {
      settle(item.key, { state: "working", message: "올리는 중" });
      try {
        onUploaded(await send(item.prepared, place, uploader));
        settle(item.key, { state: "done", message: "올렸습니다" });
      } catch (error) {
        settle(item.key, failure(error));
        left.push(item);
      }
    }
    setWaiting(left);
    setBusy(false);
  }

  function discardWaiting() {
    for (const item of waiting) {
      settle(item.key, { state: "failed", message: "넣지 않음" });
    }
    setWaiting([]);
  }

  if (!introduced) {
    return (
      <div className={styles.sheet}>
        <label className={styles.field}>
          암호
          <input
            type="password"
            autoComplete="off"
            value={passcode}
            onChange={(event) => setPasscode(event.target.value)}
          />
        </label>
        <div className={styles.field}>
          이름
          <div className={styles.names}>
            {ARTISTS.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={artist === name}
                onClick={() => setArtist(name)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.actions}>
          <button type="button" onClick={onClose}>
            닫기
          </button>
          <button
            type="button"
            className={styles.primary}
            disabled={passcode.length === 0 || artist === ""}
            onClick={introduce}
          >
            확인
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.sheet}>
      <div className={styles.who}>
        <span>{artist}</span>
        <button
          type="button"
          disabled={busy || waiting.length > 0}
          onClick={() => setIntroduced(false)}
        >
          바꾸기
        </button>
      </div>

      <label className={styles.field}>
        작품
        <select
          value={selected}
          disabled={busy || waiting.length > 0}
          onChange={(event) => chooseWork(event.target.value)}
        >
          {selected === "" ? <option value="">고르기</option> : null}
          {mine.map((work) => (
            <option key={work.id} value={work.id}>
              {work.title}
            </option>
          ))}
          <option value={NEW_WORK}>새 작품 더하기</option>
        </select>
      </label>

      {selected === NEW_WORK ? (
        <form
          className={styles.place}
          onSubmit={(event) => {
            event.preventDefault();
            void addWork();
          }}
        >
          <label className={styles.field}>
            새 작품 제목
            <span className={styles.search}>
              <input
                type="text"
                autoComplete="off"
                maxLength={60}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
              <button type="submit" disabled={busy || title.trim().length === 0}>
                더하기
              </button>
            </span>
          </label>
          {workNote ? <p>{workNote}</p> : null}
        </form>
      ) : null}

      <input
        ref={picker}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          void upload(files);
        }}
      />

      {items.length > 0 ? (
        <ul className={styles.items}>
          {items.map((item) => (
            <li key={item.key} data-state={item.state}>
              <span>{item.label}</span>
              <span>{item.message}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {waiting.length > 0 ? (
        <form
          className={styles.place}
          onSubmit={(event) => {
            event.preventDefault();
            void search();
          }}
        >
          <label className={styles.field}>
            위치가 없는 사진 {waiting.length}장을 놓을 주소나 장소
            <span className={styles.search}>
              <input
                type="search"
                autoComplete="off"
                enterKeyHint="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <button type="submit" disabled={busy || query.trim().length === 0}>
                찾기
              </button>
            </span>
          </label>

          {searchNote ? <p>{searchNote}</p> : null}

          {places.length > 0 ? (
            <ul className={styles.places}>
              {places.map((place) => (
                <li key={place.key}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void placeAt(place)}
                  >
                    <span>{place.title}</span>
                    {place.detail ? <span>{place.detail}</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          <button
            type="button"
            className={styles.discard}
            disabled={busy}
            onClick={discardWaiting}
          >
            이 사진들은 넣지 않기
          </button>
        </form>
      ) : null}

      <div className={styles.actions}>
        <button type="button" onClick={onClose} disabled={busy}>
          닫기
        </button>
        <button
          type="button"
          className={styles.primary}
          disabled={busy || !uploader || waiting.length > 0}
          onClick={() => picker.current?.click()}
        >
          사진 고르기
        </button>
      </div>
    </div>
  );
}
