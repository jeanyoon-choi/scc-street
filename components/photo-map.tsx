"use client";

import { useEffect, useRef, useState } from "react";
import {
  loadKakaoMaps,
  type KakaoMap,
  type KakaoMaps,
  type KakaoOverlay,
} from "@/lib/kakao";
import type { Photo } from "@/lib/photo-key";
import styles from "./archive.module.css";

// Seoul City Hall: where the map opens while the archive is still empty.
const EMPTY_CENTER = { lat: 37.5665, lng: 126.978 };
const EMPTY_LEVEL = 7;
const SINGLE_LEVEL = 4;

type Props = {
  appKey: string;
  photos: Photo[];
  onSelect: (id: string) => void;
};

type Ready = { maps: KakaoMaps; map: KakaoMap };

export function PhotoMap({ appKey, photos, onSelect }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const overlays = useRef(new Map<string, KakaoOverlay>());
  const framed = useRef(false);
  const select = useRef(onSelect);
  const [ready, setReady] = useState<Ready | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    select.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let cancelled = false;
    loadKakaoMaps(appKey).then(
      (maps) => {
        if (cancelled || !container.current) return;
        const map = new maps.Map(container.current, {
          center: new maps.LatLng(EMPTY_CENTER.lat, EMPTY_CENTER.lng),
          level: EMPTY_LEVEL,
        });
        setReady({ maps, map });
      },
      () => {
        if (!cancelled) setFailed(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [appKey]);

  useEffect(() => {
    if (!ready) return;
    const { maps, map } = ready;
    const shown = overlays.current;
    const wanted = new Set(photos.map((photo) => photo.id));

    for (const [id, overlay] of shown) {
      if (!wanted.has(id)) {
        overlay.setMap(null);
        shown.delete(id);
      }
    }

    const added: Photo[] = [];
    for (const photo of photos) {
      if (shown.has(photo.id)) continue;
      const pin = document.createElement("button");
      pin.type = "button";
      pin.className = styles.pin;
      pin.style.backgroundImage = `url("${photo.thumbUrl}")`;
      pin.setAttribute("aria-label", "사진 보기");
      pin.addEventListener("click", () => select.current(photo.id));
      const overlay = new maps.CustomOverlay({
        position: new maps.LatLng(photo.lat, photo.lng),
        content: pin,
        xAnchor: 0.5,
        yAnchor: 0.5,
        clickable: true,
      });
      overlay.setMap(map);
      shown.set(photo.id, overlay);
      added.push(photo);
    }

    if (added.length === 0) return;
    if (!framed.current && added.length > 1) {
      const bounds = new maps.LatLngBounds();
      for (const photo of added) {
        bounds.extend(new maps.LatLng(photo.lat, photo.lng));
      }
      map.setBounds(bounds);
    } else {
      const last = added[added.length - 1];
      if (!framed.current) map.setLevel(SINGLE_LEVEL);
      map.setCenter(new maps.LatLng(last.lat, last.lng));
    }
    framed.current = true;
  }, [ready, photos]);

  return (
    <>
      <div ref={container} className={styles.map} />
      {failed ? (
        <p className={styles.notice}>
          지도를 불러오지 못했습니다. 카카오 개발자 콘솔에 이 주소가 등록되어
          있는지 확인해 주세요.
        </p>
      ) : null}
    </>
  );
}
