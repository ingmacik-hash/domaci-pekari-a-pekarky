/** Jazyky, ktoré sa dajú nastaviť v `APP_LOCALE`. `en-XA` je testovací pseudojazyk. */
export const locales = ["sk", "en-XA"] as const;
export type Locale = (typeof locales)[number];
