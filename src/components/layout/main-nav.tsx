"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { Link } from "@/components/link";
import { routes, type AppPath } from "@/lib/routes";
import { useDismiss } from "./use-dismiss";

type Props = { categories: { slug: string; name: string; icon: string }[] };

export function MainNav({ categories }: Props) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, button, panel);

  const inCategory = categories.some(({ slug }) => routes.category(slug) === pathname);
  const link = (href: AppPath, label: string) => (
    <Link
      href={href}
      className={pathname === href ? "active" : undefined}
      aria-current={pathname === href ? "page" : undefined}
    >
      {label}
    </Link>
  );

  return (
    <nav className="container main-nav" aria-label={t("label")}>
      {link(routes.recipes(), t("allRecipes"))}
      <div className={open ? "nav-dd open" : "nav-dd"}>
        <button
          type="button"
          className={inCategory ? "nav-dd-btn active" : "nav-dd-btn"}
          ref={button}
          aria-expanded={open}
          aria-controls="nav-categories"
          onClick={() => setOpen(!open)}
        >
          {t("categories")}
        </button>
        <div className="nav-dd-menu" id="nav-categories" ref={panel}>
          {categories.map(({ slug, name, icon }) => (
            <Link key={slug} href={routes.category(slug)}>
              {icon} {name}
            </Link>
          ))}
        </div>
      </div>
      {link(routes.videos(), t("videos"))}
    </nav>
  );
}
