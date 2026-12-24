import { getRequestConfig } from "next-intl/server";
import { connection } from "next/server";
import { getConfig } from "@/server/config";
import sk from "../../messages/sk.json";
import { pseudoTranslate } from "./pseudo";

export default getRequestConfig(async () => {
  // Konfigurácia je známa až pri behu. Build sa tu zastaví a stránku nechá na vykreslenie pri požiadavke.
  await connection();
  const locale = getConfig().APP_LOCALE;
  return {
    locale,
    messages: locale === "sk" ? sk : pseudoTranslate(sk),
    timeZone: "Europe/Bratislava",
  };
});
