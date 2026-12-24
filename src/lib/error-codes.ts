/** Kódy chýb z API. Text hlášky k nim vyberá klient zo slovníka, z časti `errors`. */
export type ErrorCode =
  | "invalid_input"
  | "invalid_json"
  | "forbidden_origin"
  | "payload_too_large"
  | "not_found"
  | "internal";

/** Názov poľa (vnorené s bodkou, napr. `steps.0`) a dôvod, prečo neprešlo. */
export type FieldErrors = Record<string, FieldErrorCode>;

export type FieldErrorCode = "required" | "unknown" | "invalid_type" | "too_small" | "too_big" | "invalid";

export type ErrorBody = { error: { code: ErrorCode; fields: FieldErrors } };
