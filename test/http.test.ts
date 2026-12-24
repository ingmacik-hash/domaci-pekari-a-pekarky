import { afterEach, expect, test, vi } from "vitest";
import { z } from "zod";
import { GET as health } from "@/app/api/health/route";
import { ApiError, handle } from "@/server/http";

const context = { params: Promise.resolve({}) };
const schema = z.strictObject({
  title: z.string().min(3).max(10),
  steps: z.array(z.strictObject({ text: z.string() })).optional(),
});
const echo = handle({ body: schema }, async ({ body }) => Response.json(body));

function post(body: BodyInit | null, headers: Record<string, string> = {}) {
  return new Request("http://localhost:3000/api/test", {
    method: "POST",
    body,
    headers: { Origin: "http://localhost:3000", "Content-Type": "application/json", ...headers },
    duplex: "half",
  } as RequestInit);
}

async function result(response: Promise<Response>) {
  const { status, body } = await response.then(async (r) => ({ status: r.status, body: await r.json() }));
  return { status, ...body.error };
}

afterEach(() => vi.restoreAllMocks());

test("platné telo prejde a odpoveď sa neukladá do cache", async () => {
  const response = await echo(post('{"title":"Chlieb"}'), context);
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(await response.json()).toEqual({ title: "Chlieb" });
});

test.each([
  ["neznáme pole", { title: "Chlieb", status: "approved" }, { status: "unknown" }],
  ["vnorené neznáme pole", { title: "Chlieb", steps: [{ text: "a", x: 1 }] }, { "steps.0.x": "unknown" }],
  ["nesprávny typ", { title: 5 }, { title: "invalid_type" }],
  ["chýbajúce pole", {}, { title: "required" }],
  ["krátky text", { title: "a" }, { title: "too_small" }],
  ["dlhý text", { title: "a".repeat(11) }, { title: "too_big" }],
  ["iný typ tela", [], {}],
])("%s vráti 400", async (_name, body, fields) => {
  expect(await result(echo(post(JSON.stringify(body)), context))).toEqual({
    status: 400,
    code: "invalid_input",
    fields,
  });
});

test.each([
  ["pokazený JSON", post("{")],
  ["prázdne telo", post(null)],
  ["neplatné UTF-8", post(new Uint8Array([0x22, 0xff, 0x22]))],
  ["iný Content-Type", post('{"title":"Chlieb"}', { "Content-Type": "text/plain" })],
])("%s vráti 400", async (_name, request) => {
  expect(await result(echo(request, context))).toMatchObject({ status: 400, code: "invalid_json" });
});

test("priveľké telo vráti 413 aj bez Content-Length a zvyšok sa neprečíta", async () => {
  expect(await result(echo(post(JSON.stringify({ title: "a".repeat(300_000) })), context))).toMatchObject({
    status: 413,
    code: "payload_too_large",
  });

  let sent = 0;
  const endless = new ReadableStream({
    pull(controller) {
      sent += 64 * 1024;
      controller.enqueue(new Uint8Array(64 * 1024));
    },
  });
  expect(await result(echo(post(endless), context))).toMatchObject({ status: 413 });
  expect(sent).toBeLessThan(1024 * 1024);
});

test("zápis z cudzej stránky alebo bez Origin vráti 403", async () => {
  const foreign = post('{"title":"Chlieb"}', { Origin: "https://example.test" });
  expect(await result(echo(foreign, context))).toMatchObject({ status: 403, code: "forbidden_origin" });

  const missing = post('{"title":"Chlieb"}');
  missing.headers.delete("Origin");
  expect(await result(echo(missing, context))).toMatchObject({ status: 403 });
});

test("endpoint bez schémy odmietne neočakávané telo", async () => {
  const noBody = handle({}, async () => Response.json({}));
  expect(await result(noBody(post('{"x":1}'), context))).toMatchObject({ status: 400, code: "invalid_input" });
  expect((await noBody(post(null), context)).status).toBe(200);
});

test("očakávaná chyba má svoj kód, neočakávaná neprezradí podrobnosti", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const request = () => new Request("http://localhost:3000/api/test");
  const missing = handle({}, async () => {
    throw new ApiError(404, "not_found");
  });
  expect(await result(missing(request(), context))).toEqual({ status: 404, code: "not_found", fields: {} });
  expect(log).not.toHaveBeenCalled();

  const broken = handle({}, async () => {
    throw new Error("heslo k databáze");
  });
  expect(await result(broken(request(), context))).toEqual({ status: 500, code: "internal", fields: {} });
  expect(log).toHaveBeenCalledOnce();
});

test("GET /api/health", async () => {
  const response = await health(new Request("http://localhost:3000/api/health"), context);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});
