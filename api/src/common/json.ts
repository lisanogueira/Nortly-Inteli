import { z } from 'zod';

export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export const jsonValueSchema: z.ZodType<JsonValue> = z.json();

export function toJsonValue(value: unknown): JsonValue {
  const parsed: unknown = JSON.parse(JSON.stringify(value ?? null));
  return jsonValueSchema.parse(parsed);
}

const jsonObjectSchema = z.record(z.string(), jsonValueSchema);

export function toJsonObject(value: unknown): Record<string, JsonValue> {
  const parsed: unknown = JSON.parse(JSON.stringify(value ?? {}));
  return jsonObjectSchema.parse(parsed);
}
