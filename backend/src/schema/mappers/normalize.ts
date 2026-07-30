import { UnifiedLead, UnifiedLeadSchema } from "../unifiedLead";
import { applyTransform } from "./transforms";

export interface MappingEntry {
  sourceField: string;
  canonicalField: string;
  transform?: string | null;
}

/**
 * Applies a flat source->canonical field mapping (with optional named transforms)
 * to a raw provider payload, producing a validated UnifiedLead.
 *
 * The mapping is data, not code, so it can be edited via the field-mapping UI
 * without a deploy — this function is the only place that interprets it.
 */
export function normalizeWithMapping(
  raw: Record<string, unknown>,
  mappings: MappingEntry[]
): UnifiedLead {
  const canonical: Record<string, unknown> = { status: "NEW" };

  for (const { sourceField, canonicalField, transform } of mappings) {
    if (!(sourceField in raw)) continue;
    canonical[canonicalField] = applyTransform(transform, raw[sourceField]);
  }

  return UnifiedLeadSchema.parse(canonical);
}

/** Convenience for callers holding a Map<sourceField, canonicalField> with no transforms. */
export function normalizeWithFieldMap(
  raw: Record<string, unknown>,
  fieldMap: Map<string, string>
): UnifiedLead {
  const mappings: MappingEntry[] = Array.from(fieldMap.entries()).map(([sourceField, canonicalField]) => ({
    sourceField,
    canonicalField,
  }));
  return normalizeWithMapping(raw, mappings);
}
