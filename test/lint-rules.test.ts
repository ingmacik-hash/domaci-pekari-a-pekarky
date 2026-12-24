import { ESLint } from "eslint";
import { expect, test } from "vitest";

const eslint = new ESLint();

async function rulesBroken(filePath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath });
  return result!.messages.map((message) => message.ruleId);
}

const PAGE = "src/app/example/page.tsx";
const COMPONENT = "src/components/example.tsx";
const SERVICE = "src/server/example/service.ts";

test.each([
  ["databáza zo stránky", PAGE, 'import { db } from "@/server/db";\nexport default db;'],
  ["databáza relatívnou cestou", PAGE, 'import { db } from "../../server/db/client";\nexport default db;'],
  ["ovládač pg z komponentu", COMPONENT, 'import pg from "pg";\nexport default pg;'],
  ["kysely z komponentu", COMPONENT, 'import { sql } from "kysely";\nexport default sql;'],
  ["sharp z route handlera", "src/app/api/example/route.ts", 'import sharp from "sharp";\nexport default sharp;'],
  ["databáza z src/lib", "src/lib/example.ts", 'import { db } from "@/server/db";\nexport default db;'],
  ["next/link mimo spoločného Link", COMPONENT, 'import Link from "next/link";\nexport default Link;'],
  ["Next.js v službe", SERVICE, 'import "server-only";\nimport { cookies } from "next/headers";\nexport default cookies;'],
])("zakázaný import: %s", async (_name, file, code) => {
  expect(new Set(await rulesBroken(file, code))).toEqual(new Set(["no-restricted-imports"]));
});

test.each([
  ["text v JSX", "export const A = () => <p>Ahoj</p>;", "react/jsx-no-literals"],
  ["text vo výraze", 'export const A = () => <p>{"Ahoj"}</p>;', "react/jsx-no-literals"],
  ["aria-label", 'export const A = () => <p aria-label="Ahoj" />;', "no-restricted-syntax"],
  ["placeholder vo výraze", 'export const A = () => <input placeholder={"Ahoj"} />;', "no-restricted-syntax"],
  ["titulok stránky", 'export const metadata = { title: "Ahoj" };', "no-restricted-syntax"],
  ["adresa natvrdo", 'export const A = () => <a href="/recepty" />;', "no-restricted-syntax"],
  ["adresa vo výraze", "export const A = ({ id }: { id: string }) => <a href={`/recept/${id}`} />;", "no-restricted-syntax"],
  ["vložené HTML", 'export const A = () => <p dangerouslySetInnerHTML={{ __html: "" }} />;', "react/no-danger"],
])("zakázané v komponente: %s", async (_name, code, rule) => {
  expect(await rulesBroken(COMPONENT, code)).toContain(rule);
});

test("služba musí začínať server-only", async () => {
  expect(await rulesBroken(SERVICE, "export const a = 1;")).toEqual(["no-restricted-syntax"]);
});

test("povolené použitie prejde", async () => {
  expect(
    await rulesBroken(PAGE, 'import { listCategories } from "@/server/categories/service";\nexport default listCategories;'),
  ).toEqual([]);
  expect(await rulesBroken(SERVICE, 'import "server-only";\nimport { db } from "../db/client";\nexport default db;')).toEqual([]);
});
