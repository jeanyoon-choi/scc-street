"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import type { Photo } from "@/lib/photo-key";
import type { PhotoList } from "@/lib/photos";
import type { Work } from "@/lib/works";
import { PhotoMap } from "./photo-map";
import { PhotoViewer } from "./photo-viewer";
import { UploadSheet } from "./upload-sheet";
import styles from "./archive.module.css";

type Props = {
  initial: Photo[];
  works: Work[];
  status: PhotoList["status"];
  // The upload route adds the sheet and lets a photo be deleted.
  upload?: boolean;
};

const kakaoKey = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY ?? "";

const statusNotice: Record<PhotoList["status"], string> = {
  ok: "",
  unconfigured: "사진 저장소가 아직 설정되지 않았습니다.",
  error: "사진 목록을 불러오지 못했습니다.",
};

const subscribeNever = () => () => {};

export function Archive({ initial, works: initialWorks, status, upload }: Props) {
  const [photos, setPhotos] = useState(initial);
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
  const selectedWork = selected
    ? works.find((work) => work.id === selected.workId)
    : undefined;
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
          onWorkAdded={(work) =>
            setWorks((current) =>
              current.some((item) => item.id === work.id)
                ? current
                : [...current, work],
            )
          }
          onUploaded={(photo) =>
            setPhotos((current) =>
              current.some((item) => item.id === photo.id)
                ? current
                : [...current, photo],
            )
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
          workTitle={selectedWork?.title ?? ""}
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
