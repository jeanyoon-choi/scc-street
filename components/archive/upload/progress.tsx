import type { Item } from "./presenter";
import styles from "./upload.module.css";

// One row per picked file and what became of it.
export function Progress({ items }: { items: Item[] }) {
  if (items.length === 0) return null;
  return (
    <ul className={styles.items}>
      {items.map((item) => (
        <li key={item.key} data-state={item.state}>
          <span>{item.label}</span>
          <span>{item.message}</span>
        </li>
      ))}
    </ul>
  );
}
