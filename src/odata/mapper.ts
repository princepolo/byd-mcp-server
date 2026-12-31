const TECHNICAL_KEY = /(?:^__|OBJECTID)/i;

export function unwrapODataPayload(payload: unknown): unknown {
  if (!isRecord(payload) || !("d" in payload)) {
    return payload;
  }

  const data = payload.d;
  if (isRecord(data) && Array.isArray(data.results)) {
    return {
      results: data.results.map((row) => sanitizeRecord(row)),
      count: parseCount(data.__count),
    };
  }

  return sanitizeRecord(data);
}

export function sanitizeRecord(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeRecord(item));
  }
  if (!isRecord(value)) {
    return value;
  }

  const cleaned: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value)) {
    if (TECHNICAL_KEY.test(key)) {
      continue;
    }
    cleaned[key] = sanitizeRecord(nested);
  }
  return cleaned;
}

function parseCount(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
