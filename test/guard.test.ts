import { describe, expect, it, vi } from "vitest";
import { parseConfig } from "../src/config.js";
import { ODataClient } from "../src/odata/client.js";
import { assertGetOnly, isGetMethod, ReadOnlyViolationError } from "../src/odata/guard.js";

describe("GET-only guard", () => {
  it("allows GET", () => {
    expect(() => assertGetOnly("GET")).not.toThrow();
    expect(() => assertGetOnly("get")).not.toThrow();
    expect(isGetMethod("GET")).toBe(true);
  });

  it.each(["POST", "PATCH", "PUT", "DELETE", "MERGE", "post"])(
    "rejects %s",
    (method) => {
      expect(() => assertGetOnly(method)).toThrow(ReadOnlyViolationError);
      expect(isGetMethod(method)).toBe(false);
    },
  );

  it("rejects a non-GET call before fetch runs", async () => {
    const fetchImpl = vi.fn();
    const client = new ODataClient(
      parseConfig({
        BYD_HOST: "my123456.sapbydesign.com",
        BYD_USERNAME: "reader",
        BYD_PASSWORD: "secret",
      }),
      { fetchImpl: fetchImpl as unknown as typeof fetch },
    );

    await expect(client.request("POST", "https://example.invalid/odata")).rejects.toBeInstanceOf(
      ReadOnlyViolationError,
    );
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
