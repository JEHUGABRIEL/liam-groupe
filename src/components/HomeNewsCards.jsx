"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Calendar } from "lucide-react";
import { Link } from "../lib/navLink";
import { useLangPath } from "../lib/langPath";
import SafeImg from "./SafeImg";
import styles from "./HomeNewsCards.module.css";

export default function HomeNewsCards({ items }) {
  const [active, setActive] = useState(0);
  const { t } = useTranslation();
  const p = useLangPath();

  return (
    <div className={styles.cards}>
      {items.map((item, index) => (
        <Link
          key={item.slug}
          to={p("/actualites/" + item.slug)}
          data-active={index === active}
          className={styles.card + " group relative isolate flex flex-col justify-between gap-4 overflow-hidden rounded-2xl bg-slate-950 p-4 text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white sm:p-5"}
          onMouseEnter={() => setActive(index)}
          onFocus={() => setActive(index)}
        >
          <div className="absolute inset-0 -z-20">
            <SafeImg src={item.image} alt="" className="h-full w-full" retries={3} />
          </div>
          <div aria-hidden="true" className={styles.scrim} />
          <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/20 bg-slate-950/75 px-3 py-1.5 text-xs font-semibold">
            <Calendar className="size-3.5 shrink-0" aria-hidden="true" /> {item.date}
          </span>
          <div>
            <h3 className="text-lg font-bold leading-tight sm:text-xl">{item.title}</h3>
            <div className={styles.details}>
              <div className="min-h-0 overflow-hidden">
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-200">{item.excerpt}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold group-hover:underline group-focus-visible:underline">
                  {t("common.readMore")} <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </span>
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
