"use client";

import { useEffect, useRef, useState } from "react";
import type { Photo } from "../model";
import {
  loadKakaoMaps,
  type KakaoMap,
  type KakaoMaps,
  type KakaoOverlay,
} from "../transport";
import { diffPins, frame } from "./presenter";
import styles from "./map.module.css";

// Seoul City Hall: where the map opens while the archive is still empty.
const EMPTY_CENTER = { lat: 37.5665, lng: 126.978 };
const EMPTY_LEVEL = 7;
const CLOSE_LEVEL = 4;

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
    const { removed, added } = diffPins(shown.keys(), photos);

    for (const id of removed) {
      shown.get(id)?.setMap(null);
      shown.delete(id);
    }

    for (const photo of added) {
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
    }

    const framing = frame(added, framed.current);
    if (!framing) return;
    if (framing.kind === "fit") {
      const bounds = new maps.LatLngBounds();
      for (const point of framing.points) {
        bounds.extend(new maps.LatLng(point.lat, point.lng));
      }
      map.setBounds(bounds);
    } else {
      if (framing.closeIn) map.setLevel(CLOSE_LEVEL);
      map.setCenter(new maps.LatLng(framing.point.lat, framing.point.lng));
    }
    framed.current = true;
  }, [ready, photos]);

  return (
    <>
      <div ref={container} className={styles.map} />
      {failed ? (
        <p className={styles.failed}>
          지도를 불러오지 못했습니다. 카카오 개발자 콘솔에 이 주소가 등록되어
          있는지 확인해 주세요.
        </p>
      ) : null}
    </>
  );
}
