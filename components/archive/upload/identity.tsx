"use client";

import { useState } from "react";
import { ARTISTS, isArtist, type Artist } from "../model";
import { recall, remember } from "../transport";
import styles from "./upload.module.css";

export type Identity = { passcode: string; artist: Artist };

// What this device already knows about who uploads, if both parts are there.
export function recallIdentity(): Identity | null {
  const passcode = recall("passcode");
  const artist = recall("artist");
  return passcode !== "" && isArtist(artist) ? { passcode, artist } : null;
}

type Props = {
  onDone: (identity: Identity) => void;
  onClose: () => void;
};

// The first step on a device: the shared passcode and which member this is.
export function IdentityStep({ onDone, onClose }: Props) {
  const [passcode, setPasscode] = useState(() => recall("passcode"));
  const [artist, setArtist] = useState<Artist | "">(() => {
    const stored = recall("artist");
    return isArtist(stored) ? stored : "";
  });

  function confirm() {
    if (artist === "") return;
    remember("passcode", passcode);
    remember("artist", artist);
    onDone({ passcode, artist });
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
          onClick={confirm}
        >
          확인
        </button>
      </div>
    </div>
  );
}
