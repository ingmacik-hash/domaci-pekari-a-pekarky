"use client";

import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { DESKTOP_VIEW, VIEW_COOKIE } from "@/lib/view-mode";

const SMALL_SCREEN_PX = 820;
const ONE_YEAR_S = 365 * 24 * 60 * 60;

/** Prepínač mobilnej a počítačovej verzie. Ponúka sa len na malých obrazovkách. */
export function ViewSwitch({ desktop }: { desktop: boolean }) {
  const t = useTranslations("footer");
  const smallScreen = useSyncExternalStore(
    () => () => {},
    () => Math.min(screen.width, screen.height) <= SMALL_SCREEN_PX,
    () => false,
  );
  if (!desktop && !smallScreen) return null;

  const toggle = () => {
    document.cookie = `${VIEW_COOKIE}=${DESKTOP_VIEW}; path=/; samesite=lax; max-age=${desktop ? 0 : ONE_YEAR_S}`;
    location.reload();
  };

  return (
    <p className="container view-switch">
      <button type="button" className="link-btn" onClick={toggle}>
        {desktop ? t("showMobile") : t("showDesktop")}
      </button>
    </p>
  );
}
