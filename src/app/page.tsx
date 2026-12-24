import { useTranslations } from "next-intl";

/** Dočasný úvod, obsah doplní U05. */
export default function HomePage() {
  const t = useTranslations("home");
  return (
    <>
      <h1 className="page-title">{t("title")}</h1>
      <p className="empty">{t("preparing")}</p>
    </>
  );
}
