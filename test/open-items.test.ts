import { describe, expect, it, vi } from "vitest";
import { parseConfig } from "../src/config.js";
import { AR_OPEN_ITEM_SELECT, listArOpenItems } from "../src/byd/open-items.js";
import { ODataClient } from "../src/odata/client.js";

describe("AR open-items query", () => {
  it("keeps a small metadata-backed select of characteristics and key figures", () => {
    expect(AR_OPEN_ITEM_SELECT.length).toBeLessThanOrEqual(12);
    expect(AR_OPEN_ITEM_SELECT).toEqual(
      expect.arrayContaining([
        "CBUS_PART_UUID",
        "TBUS_PART_UUID",
        "CCOMPANY_UUID",
        "KCOPEN_CURRLIT",
        "RCOPEN_CURRLIT",
      ]),
    );
  });

  it("always sends $select and a company filter on the default analytics service", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      expect(url).toContain("/sap/byd/odata/ana_businessanalytics_analytics.svc/RPFINGLAU08_Q0002QueryResults?");
      expect(url).toContain("%24select=");
      for (const field of AR_OPEN_ITEM_SELECT) {
        expect(decodeURIComponent(url)).toContain(field);
      }
      expect(decodeURIComponent(url)).toContain("PARA_COMPANY eq '1000000'");
      expect(decodeURIComponent(url)).not.toContain("PARA_SETOFBKS");
      return new Response(JSON.stringify({ d: { results: [], __count: "0" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    const config = parseConfig({
      BYD_HOST: "my123456.sapbydesign.com",
      BYD_USERNAME: "reader",
      BYD_PASSWORD: "not-a-real-secret",
      BYD_COMPANY_ID: "1000000",
    });
    const client = new ODataClient(config, { fetchImpl: fetchImpl as unknown as typeof fetch });

    await listArOpenItems(client, config, { keyDate: "2026-12-31", top: 5 });
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("does not filter by company when BYD_COMPANY_ID is unset", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      expect(decodeURIComponent(url)).not.toContain("PARA_COMPANY");
      expect(url).toContain("%24select=");
      return new Response(JSON.stringify({ d: { results: [], __count: "0" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    const config = parseConfig({
      BYD_HOST: "my123456.sapbydesign.com",
      BYD_USERNAME: "reader",
      BYD_PASSWORD: "not-a-real-secret",
    });
    const client = new ODataClient(config, { fetchImpl: fetchImpl as unknown as typeof fetch });

    await listArOpenItems(client, config, { keyDate: "2026-12-31", top: 5 });
    expect(fetchImpl).toHaveBeenCalledOnce();
  });
});
