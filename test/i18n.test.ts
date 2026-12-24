import { createTranslator } from "next-intl";
import { expect, test } from "vitest";
import { pseudoTranslate } from "@/i18n/pseudo";
import type { ErrorCode } from "@/lib/error-codes";
import sk from "../messages/sk.json";

test("neexistujúci kľúč neprejde kontrolou typov", () => {
  const t = createTranslator({ locale: "sk", messages: sk, namespace: "header", onError: () => {} });
  t("menu");
  // @ts-expect-error Kľúč v slovníku nie je. Keby typy prestali strážiť kľúče, `npm run typecheck` tu zlyhá.
  t("missing");
});

test("každý kód chyby má hlášku v slovníku", () => {
  const messages: Record<ErrorCode, string> = sk.errors;
  expect(Object.values(messages).every(Boolean)).toBe(true);
});

test("pseudopreklad mení len text, nie premenné, značky a zápis množného čísla", () => {
  const messages = pseudoTranslate({
    plain: "Recepty",
    nested: { rich: "Domáci <em>a pekárky</em>", variable: "© {year} autori" },
    plural: "{count, plural, one {# recept} few {# recepty} other {# receptov}}",
  });
  expect(messages.plain).toBe("[Rëçëptÿ]");
  expect(messages.nested).toEqual({ rich: "[Dömáçï <em>ä pëkárkÿ</em>]", variable: "[© {year} äütörï]" });

  const t = createTranslator({ locale: "en-XA", messages: { plural: messages.plural } as Record<string, string> });
  expect(t("plural", { count: 1 })).toBe("[1 rëçëpt]");
  expect(t("plural", { count: 5 })).toBe("[5 rëçëptöv]");
});
