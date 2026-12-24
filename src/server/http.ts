import "server-only";
import type { z } from "zod";
import type { ErrorBody, ErrorCode, FieldErrorCode, FieldErrors } from "@/lib/error-codes";
import { getConfig } from "./config";

const MAX_JSON_BYTES = 256 * 1024;

/** Očakávaná chyba, ktorú API vráti s daným stavom. Všetko ostatné skončí ako 500. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    readonly fields: FieldErrors = {},
  ) {
    super(code);
  }
}

/** Len `z.strictObject`: pri obyčajnom `z.object` by neznáme pole ticho zmizlo. */
type StrictSchema = z.ZodObject<z.core.$ZodShape, z.core.$strict>;

type RouteContext<P> = { params: Promise<P> };
type HandlerInput<B, P> = { request: Request; params: P; body: B };

/** Spoločný obal route handlerov: `Origin`, limit tela, schéma a jednotný tvar chýb. */
export function handle<P = Record<never, never>>(
  options: { body?: undefined },
  run: (input: HandlerInput<undefined, P>) => Promise<Response>,
): (request: Request, context: RouteContext<P>) => Promise<Response>;
export function handle<S extends StrictSchema, P = Record<never, never>>(
  options: { body: S },
  run: (input: HandlerInput<z.output<S>, P>) => Promise<Response>,
): (request: Request, context: RouteContext<P>) => Promise<Response>;
export function handle<P>(
  options: { body?: StrictSchema },
  run: (input: HandlerInput<never, P>) => Promise<Response>,
) {
  return async (request: Request, context: RouteContext<P>) => {
    let response: Response;
    try {
      checkOrigin(request);
      const body = await readBody(request, options.body);
      response = await run({ request, params: await context.params, body: body as never });
    } catch (error) {
      response = errorResponse(error);
    }
    if (!response.headers.has("Cache-Control")) response.headers.set("Cache-Control", "no-store");
    return response;
  };
}

function checkOrigin(request: Request) {
  if (request.method === "GET" || request.method === "HEAD") return;
  if (request.headers.get("Origin") !== getConfig().APP_ORIGIN) throw new ApiError(403, "forbidden_origin");
}

async function readBody(request: Request, schema: StrictSchema | undefined): Promise<unknown> {
  const bytes = await readLimited(request);
  if (!schema) {
    // Endpoint telo nečaká. Radšej ho odmietne, než by ho ticho zahodil.
    if (bytes.length > 0) throw new ApiError(400, "invalid_input");
    return undefined;
  }

  const type = request.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase();
  if (type !== "application/json") throw new ApiError(400, "invalid_json");

  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new ApiError(400, "invalid_json");
  }

  const result = schema.safeParse(json, { reportInput: true });
  if (!result.success) throw new ApiError(400, "invalid_input", fieldErrors(result.error));
  return result.data;
}

/** Limit stráži už pri čítaní, lebo `Content-Length` môže chýbať alebo klamať. */
async function readLimited(request: Request): Promise<Uint8Array> {
  if (Number(request.headers.get("Content-Length")) > MAX_JSON_BYTES) throw new ApiError(413, "payload_too_large");
  if (!request.body) return new Uint8Array();

  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.length;
    if (size > MAX_JSON_BYTES) throw new ApiError(413, "payload_too_large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function fieldErrors(error: z.ZodError): FieldErrors {
  const fields: FieldErrors = {};
  for (const issue of error.issues) {
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) fields[[...issue.path, key].join(".")] = "unknown";
    } else if (issue.path.length > 0) {
      fields[issue.path.join(".")] ??= fieldErrorCode(issue);
    }
  }
  return fields;
}

function fieldErrorCode(issue: z.core.$ZodIssue): FieldErrorCode {
  switch (issue.code) {
    case "invalid_type":
      return issue.input === undefined ? "required" : "invalid_type";
    case "too_small":
    case "too_big":
      return issue.code;
    default:
      return "invalid";
  }
}

function errorResponse(error: unknown): Response {
  let known: ApiError;
  if (error instanceof ApiError) {
    known = error;
  } else {
    console.error(error);
    known = new ApiError(500, "internal");
  }
  const body: ErrorBody = { error: { code: known.code, fields: known.fields } };
  return Response.json(body, { status: known.status });
}
