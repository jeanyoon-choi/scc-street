"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { PhotoMap } from "../map";
import {
  titleOfWork,
  type ListingStatus,
  type Photo,
  type Work,
} from "../model";
import { UploadSheet } from "../upload";
import { PhotoViewer } from "../viewer";
import styles from "./screen.module.css";

type Props = {
  photos: Photo[];
  works: Work[];
  status: ListingStatus;
  // The upload route adds the sheet and lets a photo be deleted.
  upload?: boolean;
};

const kakaoKey = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY ?? "";

const statusNotice: Record<ListingStatus, string> = {
  ok: "",
  unconfigured: "사진 저장소가 아직 설정되지 않았습니다.",
  error: "사진 목록을 불러오지 못했습니다.",
};

const subscribeNever = () => () => {};

function withOnce<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((existing) => existing.id === item.id)
    ? list
    : [...list, item];
}

export function ArchiveScreen({
  photos: initialPhotos,
  works: initialWorks,
  status,
  upload,
}: Props) {
  const [photos, setPhotos] = useState(initialPhotos);
  const [works, setWorks] = useState(initialWorks);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(true);
  // The sheet reads what this device remembers, so it renders in the browser only.
  const inBrowser = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );

  const selected = photos.find((photo) => photo.id === selectedId) ?? null;
  const select = useCallback((id: string) => setSelectedId(id), []);
  const notice = kakaoKey
    ? statusNotice[status]
    : "카카오맵 키가 아직 설정되지 않았습니다.";

  return (
    <main className={styles.archive}>
      {kakaoKey ? (
        <PhotoMap appKey={kakaoKey} photos={photos} onSelect={select} />
      ) : null}
      {notice ? <p className={styles.notice}>{notice}</p> : null}

      {upload && inBrowser && sheetOpen ? (
        <UploadSheet
          appKey={kakaoKey}
          works={works}
          onWorkAdded={(work) => setWorks((current) => withOnce(current, work))}
          onUploaded={(photo) =>
            setPhotos((current) => withOnce(current, photo))
          }
          onClose={() => setSheetOpen(false)}
        />
      ) : null}

      {upload && !sheetOpen ? (
        <button
          type="button"
          className={styles.open}
          onClick={() => setSheetOpen(true)}
        >
          사진 올리기
        </button>
      ) : null}

      {selected ? (
        <PhotoViewer
          key={selected.id}
          photo={selected}
          workTitle={titleOfWork(works, selected.workId)}
          canDelete={Boolean(upload)}
          onDeleted={(id) => {
            setPhotos((current) => current.filter((item) => item.id !== id));
            setSelectedId(null);
          }}
          onClose={() => setSelectedId(null)}
        />
      ) : null}
    </main>
  );
}
