import { useTranslations } from "next-intl";

/** Názov webu so zvýraznenou druhou časťou. */
export function Brand() {
  return useTranslations().rich("brand", { em: (chunks) => <em>{chunks}</em> });
}
