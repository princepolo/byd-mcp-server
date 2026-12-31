import { describe, expect, it, vi } from "vitest";
import { parseConfig } from "../src/config.js";
import {
  AR_OPEN_ITEM_DETAIL_SELECT,
  AR_OPEN_ITEM_SELECT,
  listArOpenItems,
} from "../src/byd/open-items.js";
import { groupReceivablesAccounts } from "../src/byd/receivables.js";
import { asResults } from "../src/byd/result.js";
import { ODataClient } from "../src/odata/client.js";
import { unwrapODataPayload } from "../src/odata/mapper.js";

const emptyPayload = { d: { results: [], __count: "0" } };

const overdueRow = {
  CIM_B_BTD_ID: "INV-1",
  CSP_CDT_F_DATE: "/Date(1767139200000)/",
  KCOVERDUE_DAYS: "12",
  FCOVERDUE_DAYS: "12",
  KCOPEN_ITEM_AMOUNT: "150.00",
  FCOPEN_ITEM_AMOUNT: "150.00",
  UCOPEN_ITEM_AMOUNT: "EUR",
  RCOPEN_ITEM_AMOUNT: "EUR",
  KCDUN_LVL: "1",
  FCDUN_LVL: "1",
};

const detailRow = {
  CIM_BP_UUID: "CUST1",
  TIM_BP_UUID: "Example Customer",
  CCOMP_UUID: "1000000",
  TCOMP_UUID: "Example Company",
  CIM_B_BTD_ID: "INV-1",
  CSP_CDT_F_DATE: "/Date(1767139200000)/",
  KCOPEN_ITEM_AMOUNT: "150.00",
  FCOPEN_ITEM_AMOUNT: "150.00",
  UCOPEN_ITEM_AMOUNT: "EUR",
  RCOPEN_ITEM_AMOUNT: "EUR",
  CIM_DUN_LEVEL: 1,
};

describe("AR open-items query", () => {
  it("selects overdue-item characteristics and key figures", () => {
    expect(AR_OPEN_ITEM_SELECT).toEqual(
      expect.arrayContaining([
        "CIM_B_BTD_ID",
        "CSP_CDT_F_DATE",
        "KCOVERDUE_DAYS",
        "KCOPEN_ITEM_AMOUNT",
        "UCOPEN_ITEM_AMOUNT",
        "KCDUN_LVL",
        "FCOPEN_ITEM_AMOUNT",
        "RCOPEN_ITEM_AMOUNT",
      ]),
    );
  });

  it("queries Overdue Items Receivables with an explicit $select and accepts 0 rows", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      expect(url).toContain(
        "/sap/byd/odata/ana_businessanalytics_analytics.svc/RPFINDUEU04_QICP0012QueryResults?",
      );
      expect(url).toContain("%24select=");
      for (const field of AR_OPEN_ITEM_SELECT) {
        expect(decodeURIComponent(url)).toContain(field);
      }
      expect(decodeURIComponent(url)).not.toContain("PARA_SETOFBKS");
      expect(decodeURIComponent(url)).not.toContain("PARA_COMPANY");
      return new Response(JSON.stringify(emptyPayload), {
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
    const payload = await listArOpenItems(client, config, { keyDate: "2026-12-31", top: 5 });

    expect(asResults(payload)).toEqual([]);
    expect(payload).toEqual({ results: [], count: 0 });
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("uses the customer detail report when company ID is set", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      expect(url).toContain(
        "/sap/byd/odata/ana_businessanalytics_analytics.svc/RPFINDUEU04_Q0009QueryResults?",
      );
      expect(decodeURIComponent(url)).toContain("PARA_COMPANY eq '1000000'");
      for (const field of AR_OPEN_ITEM_DETAIL_SELECT) {
        expect(decodeURIComponent(url)).toContain(field);
      }
      expect(decodeURIComponent(url)).not.toContain("PARA_SETOFBKS");
      return new Response(JSON.stringify({ d: { results: [detailRow], __count: "1" } }), {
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
    const payload = await listArOpenItems(client, config, { keyDate: "2026-12-31", top: 5 });
    const rows = asResults(payload);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      CIM_BP_UUID: "CUST1",
      CCOMP_UUID: "1000000",
      KCOPEN_ITEM_AMOUNT: "150.00",
    });
  });

  it("maps a mocked overdue row and treats an empty unwrap as valid", () => {
    const unwrapped = unwrapODataPayload({ d: { results: [overdueRow], __count: "1" } });
    expect(asResults(unwrapped)[0]).toMatchObject({
      CIM_B_BTD_ID: "INV-1",
      KCOPEN_ITEM_AMOUNT: "150.00",
      RCOPEN_ITEM_AMOUNT: "EUR",
    });
    expect(asResults(unwrapODataPayload(emptyPayload))).toEqual([]);
    expect(groupReceivablesAccounts([])).toEqual([]);
    expect(groupReceivablesAccounts([detailRow])).toEqual([
      {
        customerId: "CUST1",
        customerName: "Example Customer",
        businessPartnerUuid: "CUST1",
        openItemCount: 1,
        openAmount: 150,
        currency: "EUR",
      },
    ]);
  });
});
