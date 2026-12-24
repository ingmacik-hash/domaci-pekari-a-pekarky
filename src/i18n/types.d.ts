import type messages from "../../messages/sk.json";
import type { Locale } from "./locales";

// Neexistujúci kľúč slovníka je chyba typov.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
