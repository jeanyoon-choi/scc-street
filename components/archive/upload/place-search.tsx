"use client";

import { useState } from "react";
import { findPlaces, type FoundPlace } from "../transport";
import styles from "./upload.module.css";

type Props = {
  appKey: string;
  // How many photos without a position are waiting for a place.
  count: number;
  disabled: boolean;
  onPick: (place: FoundPlace) => void;
  onDiscard: () => void;
};

// Finds a place by address or name for photos that carry no position.
export function PlaceSearch({ appKey, count, disabled, onPick, onDiscard }: Props) {
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<FoundPlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [note, setNote] = useState("");
  const idle = !disabled && !searching;

  async function search() {
    const text = query.trim();
    if (!text) return;
    setSearching(true);
    setNote("");
    try {
      const found = await findPlaces(appKey, text);
      setPlaces(found);
      if (found.length === 0) setNote("찾은 곳이 없습니다.");
    } catch {
      setPlaces([]);
      setNote("주소를 찾지 못했습니다.");
    }
    setSearching(false);
  }

  return (
    <form
      className={styles.place}
      onSubmit={(event) => {
        event.preventDefault();
        void search();
      }}
    >
      <label className={styles.field}>
        위치가 없는 사진 {count}장을 놓을 주소나 장소
        <span className={styles.search}>
          <input
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button type="submit" disabled={!idle || query.trim().length === 0}>
            찾기
          </button>
        </span>
      </label>

      {note ? <p>{note}</p> : null}

      {places.length > 0 ? (
        <ul className={styles.places}>
          {places.map((place) => (
            <li key={place.key}>
              <button type="button" disabled={!idle} onClick={() => onPick(place)}>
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
        disabled={!idle}
        onClick={onDiscard}
      >
        이 사진들은 넣지 않기
      </button>
    </form>
  );
}
