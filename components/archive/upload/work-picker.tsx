"use client";

import { useState } from "react";
import type { Work } from "../model";
import { addWork, reasonOf } from "../transport";
import type { Identity } from "./identity";
import { NEW_WORK } from "./presenter";
import styles from "./upload.module.css";

type Props = {
  identity: Identity;
  // The member's own works and what `resolveChoice` says is chosen.
  mine: Work[];
  selected: string;
  disabled: boolean;
  onChoose: (choice: string) => void;
  onWorkAdded: (work: Work) => void;
};

// Picks one of the member's works, or records a new one by its title.
export function WorkPicker({
  identity,
  mine,
  selected,
  disabled,
  onChoose,
  onWorkAdded,
}: Props) {
  const [title, setTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [note, setNote] = useState("");

  async function add() {
    const text = title.trim();
    if (!text) return;
    setAdding(true);
    setNote("");
    try {
      const work = await addWork(identity.artist, text, identity.passcode);
      onWorkAdded(work);
      onChoose(work.id);
      setTitle("");
    } catch (error) {
      setNote(reasonOf(error, "작품을 더하지 못했습니다."));
    }
    setAdding(false);
  }

  return (
    <>
      <label className={styles.field}>
        작품
        <select
          value={selected}
          disabled={disabled || adding}
          onChange={(event) => {
            setNote("");
            onChoose(event.target.value);
          }}
        >
          {selected === "" ? <option value="">고르기</option> : null}
          {mine.map((work) => (
            <option key={work.id} value={work.id}>
              {work.title}
            </option>
          ))}
          <option value={NEW_WORK}>새 작품 더하기</option>
        </select>
      </label>

      {selected === NEW_WORK ? (
        <form
          className={styles.place}
          onSubmit={(event) => {
            event.preventDefault();
            void add();
          }}
        >
          <label className={styles.field}>
            새 작품 제목
            <span className={styles.search}>
              <input
                type="text"
                autoComplete="off"
                maxLength={60}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
              <button
                type="submit"
                disabled={disabled || adding || title.trim().length === 0}
              >
                더하기
              </button>
            </span>
          </label>
          {note ? <p>{note}</p> : null}
        </form>
      ) : null}
    </>
  );
}
