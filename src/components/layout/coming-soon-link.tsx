"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { showToast } from "@/components/toast";

/** Odkaz na časť webu, ktorá ešte neexistuje. Kontakt nahradí U17, Reklamu odstráni U14. */
export function ComingSoonLink({ children }: { children: ReactNode }) {
  const t = useTranslations("toast");
  return (
    <a
      href="#"
      onClick={(event) => {
        event.preventDefault();
        showToast(t("comingSoon"));
      }}
    >
      {children}
    </a>
  );
}
