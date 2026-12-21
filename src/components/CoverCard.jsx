"use client";

import { useRef } from "react";
import { useInView } from "framer-motion";
import SafeImg from "./SafeImg";
import styles from "./CoverCard.module.css";

export default function CoverCard({ image, imageAction, children, className = "", eager = false }) {
  const ref = useRef(null);
  const inView = useInView(ref, { amount: 0.55 });

  return (
    <article ref={ref} data-in-view={inView} className={styles.card + " " + className}>
      <div className={styles.media}>
        <SafeImg src={image} alt="" className="h-full w-full" retries={3} eager={eager} />
        {imageAction}
      </div>
      <div className={styles.curtain}>{children}</div>
    </article>
  );
}
