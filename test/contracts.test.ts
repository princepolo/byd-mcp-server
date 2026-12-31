import { describe, expect, it, vi } from "vitest";
import {
  compactContract,
  getCustomerContract,
  searchCustomerContracts,
} from "../src/byd/contracts.js";
import { parseConfig } from "../src/config.js";
import { ODataClient } from "../src/odata/client.js";

const tenantEnv = {
  BYD_HOST: "my123456.sapbydesign.com",
  BYD_USERNAME: "reader",
  BYD_PASSWORD: "secret",
};

function jsonResponse(payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

describe("customer contract tools", () => {
  it("searches khcontract CustomerContractCollection by ID and BuyerID", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      expect(String(url)).toContain("/sap/byd/odata/cust/v1/khcontract/CustomerContractCollection?");
      expect(String(url)).toContain("%24filter=ID%20eq%20%2711%27%20and%20BuyerID%20eq%20%27EXT1%27");
      expect(String(url)).toContain("%24select=ObjectID%2CUUID%2CID%2CBuyerID");
      expect(String(url)).toContain("%24inlinecount=allpages");
      return jsonResponse({
        d: {
          __count: "1",
          results: [
            {
              __metadata: { uri: "https://example.invalid/contract" },
              ObjectID: "ABC",
              UUID: "00163E03-0680-1EE2-85D6-96F43CF810AC",
              ID: "11",
              BuyerID: "EXT1",
            },
          ],
        },
      });
    });

    const config = parseConfig(tenantEnv);
    const client = new ODataClient(config, { fetchImpl: fetchImpl as unknown as typeof fetch });
    const payload = await searchCustomerContracts(client, config, {
      id: "11",
      customerId: "EXT1",
      top: 20,
    });

    expect(payload).toEqual({
      results: [
        {
          UUID: "00163E03-0680-1EE2-85D6-96F43CF810AC",
          ID: "11",
          BuyerID: "EXT1",
        },
      ],
      count: 1,
    });
    expect(JSON.stringify(payload)).not.toContain("ObjectID");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0]?.[1]).toMatchObject({ method: "GET" });
  });

  it("gets one contract and returns compact invoice-schedule JSON", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      expect(String(url)).toContain("/sap/byd/odata/cust/v1/khcontract/CustomerContractCollection?");
      expect(String(url)).toContain("%24filter=ID%20eq%20%2711%27");
      expect(String(url)).toContain(
        "%24expand=CustomerContractInvoiceSchedule%2FCustomerContractToBeScheduledItem",
      );
      return jsonResponse({
        d: {
          results: [
            {
              __metadata: { uri: "https://example.invalid/contract" },
              ObjectID: "ABC",
              UUID: "00163E03-0680-1EE2-85D6-96F43CF810AC",
              ID: "11",
              BuyerID: "",
              CustomerContractInvoiceSchedule: {
                ObjectID: "SCHED",
                ParentObjectID: "ABC",
                LifeCycleStatusCode: "2",
                CustomerContract: { __deferred: { uri: "https://example.invalid/parent" } },
                CustomerContractToBeScheduledItem: [
                  {
                    ObjectID: "ITEM",
                    ParentObjectID: "SCHED",
                    ID: "10",
                    StartDate: "/Date(1350259200000)/",
                    EndDate: "/Date(1381795200000)/",
                    LifeCycleStatusCode: "2",
                    QuantityTypeCode: "TIME",
                    Amount: "7200.000000",
                    currencyCode: "EUR",
                    InvoiceScheduleTypeCode: "1",
                    CustomerContractInvoiceSchedule: {
                      __deferred: { uri: "https://example.invalid/schedule" },
                    },
                  },
                ],
              },
            },
          ],
        },
      });
    });

    const config = parseConfig(tenantEnv);
    const client = new ODataClient(config, { fetchImpl: fetchImpl as unknown as typeof fetch });
    const payload = await getCustomerContract(client, config, "11");

    expect(payload).toEqual({
      ID: "11",
      UUID: "00163E03-0680-1EE2-85D6-96F43CF810AC",
      BuyerID: "",
      CustomerContractInvoiceSchedule: {
        LifeCycleStatusCode: "2",
        CustomerContractToBeScheduledItem: [
          {
            ID: "10",
            StartDate: "/Date(1350259200000)/",
            EndDate: "/Date(1381795200000)/",
            LifeCycleStatusCode: "2",
            QuantityTypeCode: "TIME",
            Amount: "7200.000000",
            currencyCode: "EUR",
            InvoiceScheduleTypeCode: "1",
          },
        ],
      },
    });
  });

  it("uses a configured contract service name override", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      expect(String(url)).toContain("/cust/v1/bydmcp_customercontract_ro/CustomerContractCollection?");
      return jsonResponse({ d: { results: [] } });
    });
    const config = parseConfig({
      ...tenantEnv,
      BYD_SERVICE_CUSTOMER_CONTRACT: "bydmcp_customercontract_ro",
    });
    const client = new ODataClient(config, { fetchImpl: fetchImpl as unknown as typeof fetch });
    await searchCustomerContracts(client, config, {});
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("throws when the contract ID is missing", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ d: { results: [] } }));
    const config = parseConfig(tenantEnv);
    const client = new ODataClient(config, { fetchImpl: fetchImpl as unknown as typeof fetch });
    await expect(getCustomerContract(client, config, "missing")).rejects.toThrow(
      /No customer contract found for ID missing/,
    );
  });

  it("drops deferred invoice-schedule links from compact JSON", () => {
    expect(
      compactContract({
        ID: "81",
        UUID: "uuid",
        BuyerID: "EXT12345679",
        CustomerContractInvoiceSchedule: {
          __deferred: { uri: "https://example.invalid/schedule" },
        },
      }),
    ).toEqual({
      ID: "81",
      UUID: "uuid",
      BuyerID: "EXT12345679",
    });
  });
});
