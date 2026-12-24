import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/components/link";
import { routes } from "@/lib/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notFound");
  return { title: t("title") };
}

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <div className="empty">
      <h1 className="page-title">{t("title")}</h1>
      <p>{t("text")}</p>
      <Link href={routes.home()} className="btn">
        {t("home")}
      </Link>
    </div>
  );
}
