import "server-only";
import { z } from "zod";
import { locales } from "@/i18n/locales";

const schema = z.object({
  APP_ENV: z.enum(["local", "preview", "production"]),
  APP_ORIGIN: z.string().refine(isOrigin, "má byť adresa bez cesty a lomky na konci, napríklad http://localhost:3000"),
  APP_LOCALE: z.enum(locales).default("sk"),
});

export type Config = z.infer<typeof schema>;

/** Overí premenné prostredia. Hodnoty do správy nevypisuje, môžu byť tajné. */
export function parseConfig(env: Record<string, string | undefined>): Config {
  const filled = Object.fromEntries(Object.entries(env).filter(([, value]) => value !== ""));
  const result = schema.safeParse(filled);
  if (result.success) return result.data;

  const problems = result.error.issues.map((issue) => {
    const name = String(issue.path[0]);
    if (filled[name] === undefined) return `  ${name}: chýba`;
    if (issue.code === "invalid_value") return `  ${name}: povolené hodnoty sú ${issue.values.join(", ")}`;
    return `  ${name}: ${issue.message}`;
  });
  throw new Error(`Neplatná konfigurácia, skontroluj .env (vzor je v .env.example):\n${problems.join("\n")}`);
}

let config: Config | undefined;

export function getConfig(): Config {
  return (config ??= parseConfig(process.env));
}

function isOrigin(value: string): boolean {
  if (!/^https?:\/\//.test(value) || !URL.canParse(value)) return false;
  return new URL(value).origin === value;
}
