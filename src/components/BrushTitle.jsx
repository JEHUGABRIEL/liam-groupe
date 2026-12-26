import styles from "./BrushTitle.module.css";

export default function BrushTitle({ children, highlightAll = false }) {
  if (typeof children !== "string" || !children.trim()) return children;

  if (highlightAll) return <span className={styles.brush}>{children}</span>;

  const words = children.trim().split(/\s+/);
  const split = Math.ceil(words.length / 2);
  const start = words.length > 1 ? words.slice(0, split).join(" ") + " " : "";
  const highlight = words.length > 1 ? words.slice(split).join(" ") : children;

  return <>{start}<span className={styles.brush}>{highlight}</span></>;
}
