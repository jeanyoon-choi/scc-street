"use client";

import { useRef, useState } from "react";
import { worksOf, type Photo, type Work } from "../model";
import { recall, remember, type Uploader } from "../transport";
import { IdentityStep, recallIdentity, type Identity } from "./identity";
import { PlaceSearch } from "./place-search";
import { NEW_WORK, resolveChoice } from "./presenter";
import { Progress } from "./progress";
import { useUpload } from "./use-upload";
import { WorkPicker } from "./work-picker";
import styles from "./upload.module.css";

type Props = {
  appKey: string;
  works: Work[];
  onWorkAdded: (work: Work) => void;
  onUploaded: (photo: Photo) => void;
  onClose: () => void;
};

// The sheet on /upload: who is uploading, for which work, then the photos.
export function UploadSheet({
  appKey,
  works,
  onWorkAdded,
  onUploaded,
  onClose,
}: Props) {
  const picker = useRef<HTMLInputElement>(null);
  const [identity, setIdentity] = useState<Identity | null>(recallIdentity);
  const [choice, setChoice] = useState(() => recall("work"));

  const mine = identity ? worksOf(works, identity.artist) : [];
  const selected = resolveChoice(mine, choice);
  const uploader: Uploader | null =
    identity && selected !== "" && selected !== NEW_WORK
      ? { ...identity, workId: selected }
      : null;
  const { items, waitingCount, busy, upload, placeAt, discard } = useUpload(
    uploader,
    onUploaded,
  );
  const held = busy || waitingCount > 0;

  if (!identity) {
    return <IdentityStep onDone={setIdentity} onClose={onClose} />;
  }

  return (
    <div className={styles.sheet}>
      <div className={styles.who}>
        <span>{identity.artist}</span>
        <button type="button" disabled={held} onClick={() => setIdentity(null)}>
          바꾸기
        </button>
      </div>

      <WorkPicker
        identity={identity}
        mine={mine}
        selected={selected}
        disabled={held}
        onChoose={(value) => {
          setChoice(value);
          if (value !== NEW_WORK) remember("work", value);
        }}
        onWorkAdded={onWorkAdded}
      />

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

      <Progress items={items} />

      {waitingCount > 0 ? (
        <PlaceSearch
          appKey={appKey}
          count={waitingCount}
          disabled={busy}
          onPick={(place) => void placeAt(place)}
          onDiscard={discard}
        />
      ) : null}

      <div className={styles.actions}>
        <button type="button" onClick={onClose} disabled={busy}>
          닫기
        </button>
        <button
          type="button"
          className={styles.primary}
          disabled={held || !uploader}
          onClick={() => picker.current?.click()}
        >
          사진 고르기
        </button>
      </div>
    </div>
  );
}
