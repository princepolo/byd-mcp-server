export function jsonResult(data: unknown): {
  content: Array<{ type: "text"; text: string }>;
} {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  };
}

export function errorResult(error: unknown): {
  content: Array<{ type: "text"; text: string }>;
  isError: true;
} {
  const message = error instanceof Error ? error.message : String(error);
  return {
    content: [{ type: "text", text: message }],
    isError: true,
  };
}

export async function runTool(
  action: () => Promise<unknown>,
): Promise<{ content: Array<{ type: "text"; text: string }>; isError?: true }> {
  try {
    return jsonResult(await action());
  } catch (error) {
    return errorResult(error);
  }
}

export function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

export function asResults(value: unknown): Record<string, unknown>[] {
  const record = asRecord(value);
  if (record && Array.isArray(record.results)) {
    return record.results.filter((row): row is Record<string, unknown> => Boolean(asRecord(row)));
  }
  if (Array.isArray(value)) {
    return value.filter((row): row is Record<string, unknown> => Boolean(asRecord(row)));
  }
  return [];
}

export function stringField(row: Record<string, unknown>, key: string): string | undefined {
  const value = row[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function numberField(row: Record<string, unknown>, key: string): number | undefined {
  const value = row[key];
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}
