"use client";

import { useRef, useState } from "react";
import type { Photo } from "@/lib/photo-key";
import { prepare, PrepareError } from "@/lib/prepare";
import { recall, remember } from "@/lib/remembered";
import styles from "./archive.module.css";

type Item = {
  key: string;
  label: string;
  state: "working" | "done" | "failed";
  message: string;
};

type Props = {
  onUploaded: (photo: Photo) => void;
  onClose: () => void;
};

async function send(
  file: File,
  passcode: string,
  name: string,
): Promise<Photo> {
  const prepared = await prepare(file);
  const form = new FormData();
  form.set("file", prepared.blob, "photo.jpg");
  form.set("lat", String(prepared.lat));
  form.set("lng", String(prepared.lng));
  form.set("takenAt", prepared.takenAt.toISOString());
  form.set("name", name);

  const response = await fetch("/api/photos", {
    method: "POST",
    headers: { "x-passcode": encodeURIComponent(passcode) },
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

export function UploadSheet({ onUploaded, onClose }: Props) {
  const picker = useRef<HTMLInputElement>(null);
  const [passcode, setPasscode] = useState(() => recall("passcode"));
  const [name, setName] = useState(() => recall("name"));
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);

  async function upload(files: File[]) {
    if (files.length === 0) return;
    remember("passcode", passcode);
    remember("name", name);
    setBusy(true);
    const batch = Date.now();
    setItems(
      files.map((file, index) => ({
        key: `${batch}-${index}`,
        label: file.name,
        state: "working",
        message: "올리는 중",
      })),
    );

    for (const [index, file] of files.entries()) {
      const key = `${batch}-${index}`;
      let result: Pick<Item, "state" | "message">;
      try {
        onUploaded(await send(file, passcode, name));
        result = { state: "done", message: "올렸습니다" };
      } catch (error) {
        result = {
          state: "failed",
          message:
            error instanceof PrepareError
              ? error.message
              : "올리지 못했습니다.",
        };
      }
      setItems((current) =>
        current.map((item) => (item.key === key ? { ...item, ...result } : item)),
      );
    }
    setBusy(false);
  }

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
      <label className={styles.field}>
        이름 (선택)
        <input
          type="text"
          autoComplete="off"
          maxLength={24}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>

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

      <div className={styles.actions}>
        <button type="button" onClick={onClose} disabled={busy}>
          닫기
        </button>
        <button
          type="button"
          className={styles.primary}
          disabled={busy || passcode.length === 0}
          onClick={() => picker.current?.click()}
        >
          사진 고르기
        </button>
      </div>
    </div>
  );
}
