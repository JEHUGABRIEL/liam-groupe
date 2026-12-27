"use client";

import { useTranslation } from "react-i18next";
import BrushTitle from "./BrushTitle";
import styles from "./PageLoading.module.css";

export default function PageLoading() {
  const { t } = useTranslation();

  return (
    <div role="status" className={styles.screen}>
      <div className={styles.content}>
        <div aria-hidden="true" className={styles.wordmark + " font-heading"}>
          LIAM <BrushTitle highlightAll>GROUPE</BrushTitle>
        </div>
        <div aria-hidden="true" className={styles.track}>
          <span />
        </div>
        <p>{t("common.loading", "Chargement…")}</p>
      </div>
    </div>
  );
}
