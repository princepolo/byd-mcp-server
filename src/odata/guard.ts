export class ReadOnlyViolationError extends Error {
  readonly method: string;

  constructor(method: string) {
    super(`GET-only guard rejected HTTP method ${method}. This server issues ByD reads only.`);
    this.name = "ReadOnlyViolationError";
    this.method = method;
  }
}

export function assertGetOnly(method: string | undefined): asserts method is "GET" {
  const normalized = (method ?? "GET").trim().toUpperCase();
  if (normalized !== "GET") {
    throw new ReadOnlyViolationError(normalized);
  }
}

export function isGetMethod(method: string | undefined): boolean {
  return (method ?? "GET").trim().toUpperCase() === "GET";
}
