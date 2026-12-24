"use client";

import { useTranslations } from "next-intl";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { useDismiss } from "./use-dismiss";

type Props = {
  /** Logo a hľadanie. */
  start: ReactNode;
  favorites: ReactNode;
  /** Odkazy, ktoré sa na mobile schovajú pod tlačidlo menu. */
  menu: ReactNode;
  nav: ReactNode;
};

/** Hlavička s mobilným menu. Trieda `menu-open` je na celej hlavičke, preto je klientska. */
export function HeaderShell({ start, favorites, menu, nav }: Props) {
  const t = useTranslations("header");
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, button, panel);

  return (
    <header className={open ? "site-header menu-open" : "site-header"}>
      <div className="container header-top">
        {start}
        <div className="header-actions">
          {favorites}
          <div className="header-menu" id="header-menu" ref={panel}>
            {menu}
          </div>
          <button
            type="button"
            className="menu-btn"
            ref={button}
            aria-label={t("menu")}
            aria-expanded={open}
            aria-controls="header-menu"
            onClick={() => setOpen(!open)}
          >
            {open ? "✕" : "☰"}
          </button>
        </div>
      </div>
      {nav}
    </header>
  );
}
