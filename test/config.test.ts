import { expect, test } from "vitest";
import { parseConfig } from "@/server/config";

const valid = { APP_ENV: "local", APP_ORIGIN: "http://localhost:3000" };

test("platná konfigurácia, jazyk je predvolene sk", () => {
  expect(parseConfig(valid)).toEqual({ ...valid, APP_LOCALE: "sk" });
  expect(parseConfig({ ...valid, APP_LOCALE: "" }).APP_LOCALE).toBe("sk");
});

test("správa vymenuje všetky chyby naraz", () => {
  expect(() => parseConfig({ APP_LOCALE: "de" })).toThrow(
    /APP_ENV: chýba\n {2}APP_ORIGIN: chýba\n {2}APP_LOCALE: povolené hodnoty sú sk, en-XA/,
  );
});

test.each(["localhost:3000", "http://localhost:3000/", "https://example.test/web", "ftp://example.test", "javascript:alert(1)"])(
  "APP_ORIGIN %s sa odmietne",
  (APP_ORIGIN) => {
    expect(() => parseConfig({ ...valid, APP_ORIGIN })).toThrow(/APP_ORIGIN: má byť adresa/);
  },
);

test("správa neobsahuje zadanú hodnotu", () => {
  expect(() => parseConfig({ ...valid, APP_ENV: "tajne-heslo" })).toThrow(
    expect.objectContaining({ message: expect.not.stringContaining("tajne-heslo") }),
  );
});
