"use client";

import { useState } from "react";
import type { Photo } from "@/lib/photo-key";
import { recall, remember } from "@/lib/remembered";
import styles from "./archive.module.css";

type Props = {
  photo: Photo;
  workTitle: string;
  canDelete: boolean;
  onDeleted: (id: string) => void;
  onClose: () => void;
};

const takenFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long",
  timeStyle: "short",
});

export function PhotoViewer({
  photo,
  workTitle,
  canDelete,
  onDeleted,
  onClose,
}: Props) {
  const [deleting, setDeleting] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function startDeleting() {
    setPasscode(recall("passcode"));
    setMessage("");
    setDeleting(true);
  }

  async function confirmDelete() {
    setBusy(true);
    setMessage("");
    const response = await fetch("/api/photos", {
      method: "DELETE",
      headers: {
        "content-type": "application/json",
        "x-passcode": encodeURIComponent(passcode),
      },
      body: JSON.stringify({ id: photo.id }),
    }).catch(() => null);
    setBusy(false);

    if (response?.ok) {
      remember("passcode", passcode);
      onDeleted(photo.id);
      return;
    }
    const body: { error?: string } | null = response
      ? await response.json().catch(() => null)
      : null;
    setMessage(body?.error ?? "지우지 못했습니다.");
  }

  return (
    <div className={styles.viewer}>
      {/* The archive serves its own WebP files; no further optimisation. */}
      <img src={photo.url} alt="" className={styles.photo} />

      <div className={styles.caption}>
        {workTitle ? <p className={styles.work}>{workTitle}</p> : null}
        {photo.name ? <p>{photo.name}</p> : null}
        <p>{takenFormat.format(new Date(photo.takenAt))}</p>
        {message ? <p>{message}</p> : null}
      </div>

      {deleting ? (
        <div className={styles.viewerActions}>
          <input
            type="password"
            autoComplete="off"
            placeholder="암호"
            aria-label="암호"
            value={passcode}
            onChange={(event) => setPasscode(event.target.value)}
          />
          <button
            type="button"
            onClick={() => setDeleting(false)}
            disabled={busy}
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => void confirmDelete()}
            disabled={busy || passcode.length === 0}
          >
            지우기
          </button>
        </div>
      ) : (
        <div className={styles.viewerActions}>
          {canDelete ? (
            <button type="button" onClick={startDeleting}>
              삭제
            </button>
          ) : null}
          <button type="button" onClick={onClose}>
            닫기
          </button>
        </div>
      )}
    </div>
  );
}
