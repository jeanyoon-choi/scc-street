"use client";

import { useCallback, useState } from "react";
import type { Photo } from "@/lib/photo-key";
import type { PhotoList } from "@/lib/photos";
import { PhotoMap } from "./photo-map";
import { PhotoViewer } from "./photo-viewer";
import { UploadSheet } from "./upload-sheet";
import styles from "./archive.module.css";

type Props = {
  initial: Photo[];
  status: PhotoList["status"];
};

const kakaoKey = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY ?? "";

const statusNotice: Record<PhotoList["status"], string> = {
  ok: "",
  unconfigured: "사진 저장소가 아직 설정되지 않았습니다.",
  error: "사진 목록을 불러오지 못했습니다.",
};

export function Archive({ initial, status }: Props) {
  const [photos, setPhotos] = useState(initial);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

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

      {uploading ? (
        <UploadSheet
          onUploaded={(photo) =>
            setPhotos((current) =>
              current.some((item) => item.id === photo.id)
                ? current
                : [...current, photo],
            )
          }
          onClose={() => setUploading(false)}
        />
      ) : (
        <button
          type="button"
          className={styles.open}
          onClick={() => setUploading(true)}
        >
          사진 올리기
        </button>
      )}

      {selected ? (
        <PhotoViewer
          key={selected.id}
          photo={selected}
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
