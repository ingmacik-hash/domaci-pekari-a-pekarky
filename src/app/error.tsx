"use client";

import { useTranslations } from "next-intl";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("serverError");
  return (
    <div className="empty">
      <h1 className="page-title">{t("title")}</h1>
      <p>{t("text")}</p>
      <button type="button" className="btn" onClick={() => retry()}>
        {t("retry")}
      </button>
    </div>
  );
}
