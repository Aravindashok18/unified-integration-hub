export type TransformFn = (value: unknown) => unknown;

function trimLower(value: unknown): unknown {
  return typeof value === "string" ? value.trim().toLowerCase() : value;
}

function trim(value: unknown): unknown {
  return typeof value === "string" ? value.trim() : value;
}

/** Best-effort normalization to E.164-ish digits-only form, keeping a leading +. */
function e164Phone(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const digits = value.replace(/[^\d+]/g, "");
  return digits;
}

function upperStatus(value: unknown): unknown {
  return typeof value === "string" ? value.trim().toUpperCase() : value;
}

export const transforms: Record<string, TransformFn> = {
  trimLower,
  trim,
  e164Phone,
  upperStatus,
};

export function applyTransform(name: string | null | undefined, value: unknown): unknown {
  if (!name) return value;
  const fn = transforms[name];
  return fn ? fn(value) : value;
}
