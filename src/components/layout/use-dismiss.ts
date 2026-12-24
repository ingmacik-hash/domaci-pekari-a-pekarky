"use client";

import { useEffect, type RefObject } from "react";

/**
 * Zatvorí otvorené menu pri kliknutí mimo neho alebo na odkaz v ňom, klávesom Escape
 * a tlačidlom Späť. Kliknutie na tlačidlo menu rieši tlačidlo samo.
 */
export function useDismiss(
  open: boolean,
  close: () => void,
  button: RefObject<HTMLElement | null>,
  panel: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element;
      if (button.current?.contains(target)) return;
      if (panel.current?.contains(target) && !target.closest("a")) return;
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      button.current?.focus();
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("popstate", close);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("popstate", close);
    };
  }, [open, close, button, panel]);
}
