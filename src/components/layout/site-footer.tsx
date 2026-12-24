import { getTranslations } from "next-intl/server";
import { cookies } from "next/headers";
import { Link } from "@/components/link";
import { routes } from "@/lib/routes";
import { DESKTOP_VIEW, VIEW_COOKIE } from "@/lib/view-mode";
import { listCategories } from "@/server/categories/service";
import { Brand } from "./brand";
import { ComingSoonLink } from "./coming-soon-link";
import { ViewSwitch } from "./view-switch";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  const desktop = (await cookies()).get(VIEW_COOKIE)?.value === DESKTOP_VIEW;

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <div className="logo">
            🥖{" "}
            <Brand />
          </div>
          <p>{t("about")}</p>
        </div>
        <div>
          <h4>{t("recipes")}</h4>
          <div>
            {(await listCategories()).map(({ slug, name }) => (
              <Link key={slug} href={routes.category(slug)}>
                {name}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <h4>{t("community")}</h4>
          <Link href={routes.addRecipe()}>{t("addRecipe")}</Link>
          <Link href={routes.videos()}>{t("videos")}</Link>
          <Link href={routes.favorites()}>{t("favorites")}</Link>
          <Link href={routes.account()}>{t("account")}</Link>
        </div>
        <div>
          <h4>{t("info")}</h4>
          <ComingSoonLink>{t("contact")}</ComingSoonLink>
          <Link href={routes.rules()}>{t("rules")}</Link>
          <ComingSoonLink>{t("ads")}</ComingSoonLink>
          <Link href={routes.privacy()}>{t("privacy")}</Link>
          <Link href={routes.account()}>{t("privacySettings")}</Link>
          <Link href={routes.cookies()}>{t("cookies")}</Link>
        </div>
      </div>
      <p className="container copyright">{t("copyright", { year: String(new Date().getFullYear()) })}</p>
      <ViewSwitch desktop={desktop} />
    </footer>
  );
}
