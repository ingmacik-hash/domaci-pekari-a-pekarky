import { getTranslations } from "next-intl/server";
import { Link } from "@/components/link";
import { routes } from "@/lib/routes";
import { listCategories } from "@/server/categories/service";
import { Brand } from "./brand";
import { HeaderShell } from "./header-shell";
import { MainNav } from "./main-nav";

export async function SiteHeader() {
  const t = await getTranslations("header");

  return (
    <HeaderShell
      start={
        <>
          <Link href={routes.home()} className="logo">
            <span className="logo-mark">🥖</span>
            <span className="logo-text">
              <Brand />
            </span>
          </Link>
          <form className="search-box" action={routes.search()} role="search">
            <input
              type="search"
              id="search"
              name="q"
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchLabel")}
            />
          </form>
        </>
      }
      favorites={
        // Počet doplní U06, zatiaľ sa obľúbené nedajú pridať.
        <Link href={routes.favorites()} className="fav-link" title={t("favorites")}>
          ♥ <span className="badge">{0}</span>
        </Link>
      }
      menu={
        <>
          <span className="account-links">
            <Link className="link-btn" href={routes.signIn()}>
              {t("signIn")}
            </Link>
            <span className="sep">·</span>
            <Link className="link-btn" href={routes.register()}>
              {t("register")}
            </Link>
          </span>
          <Link className="btn btn-small" href={routes.addRecipe()}>
            {t("addRecipe")}
          </Link>
        </>
      }
      nav={<MainNav categories={await listCategories()} />}
    />
  );
}
