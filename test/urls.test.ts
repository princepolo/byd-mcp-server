import { describe, expect, it } from "vitest";
import { parseConfig } from "../src/config.js";
import { buildArOpenItemsFilter } from "../src/byd/open-items.js";
import {
  analyticsMetadataUrl,
  analyticsQueryUrl,
  customCollectionUrl,
  customMetadataUrl,
  eqFilter,
} from "../src/odata/urls.js";

describe("OData URL building", () => {
  it("builds a custom collection URL with json, paging, and language", () => {
    const url = customCollectionUrl("my123456.sapbydesign.com", "khcustomer", "CustomerCollection", {
      filter: eqFilter("InternalID", "1000"),
      select: ["InternalID", "BusinessPartnerFormattedName"],
      top: 20,
      language: "en",
    });

    expect(url.startsWith("https://my123456.sapbydesign.com/sap/byd/odata/cust/v1/khcustomer/CustomerCollection?")).toBe(
      true,
    );
    expect(url).toContain("%24format=json");
    expect(url).toContain("%24top=20");
    expect(url).toContain("sap-language=en");
    expect(url).toContain("%24filter=InternalID%20eq%20%271000%27");
    expect(url).not.toContain("$top=101");
  });

  it("caps page size at 100 and includes skip", () => {
    const url = customCollectionUrl("my123456.sapbydesign.com", "khsupplier", "SupplierCollection", {
      top: 250,
      skip: 40,
    });
    expect(url).toContain("%24top=100");
    expect(url).toContain("%24skip=40");
  });

  it("builds analytics report and metadata URLs", () => {
    const queryUrl = analyticsQueryUrl(
      "my123456.sapbydesign.com",
      "fin_receivablesar_analytics.svc",
      "FINGLAU08_Q0002",
      { top: 10, language: "en" },
    );
    expect(queryUrl).toContain(
      "/sap/byd/odata/fin_receivablesar_analytics.svc/RPFINGLAU08_Q0002QueryResults?",
    );
    expect(queryUrl).toContain("%24format=json");

    const metadata = analyticsMetadataUrl(
      "my123456.sapbydesign.com",
      "fin_receivablesar_analytics.svc",
      "FINGLAU08_Q0002",
      "en",
    );
    expect(metadata).toContain("/fin_receivablesar_analytics.svc/$metadata?");
    expect(metadata).toContain("entityset=RPFINGLAU08_Q0002QueryResults");

    const customMetadata = customMetadataUrl("my123456.sapbydesign.com", "khpurchaseorder", "en");
    expect(customMetadata).toContain("/sap/byd/odata/cust/v1/khpurchaseorder/$metadata?");

    const contractUrl = customCollectionUrl(
      "my123456.sapbydesign.com",
      "khcontract",
      "CustomerContractCollection",
      {
        filter: eqFilter("BuyerID", "EXT1"),
        select: ["ID", "BuyerID", "UUID"],
        top: 20,
        language: "en",
      },
    );
    expect(contractUrl).toContain("/sap/byd/odata/cust/v1/khcontract/CustomerContractCollection?");
    expect(contractUrl).toContain("%24filter=BuyerID%20eq%20%27EXT1%27");
  });

  it("escapes quotes in OData string filters", () => {
    expect(eqFilter("InternalID", "O'Brien")).toBe("InternalID eq 'O''Brien'");
  });

  it("builds the AR open-items filter from tenant financial config", () => {
    const config = parseConfig({
      BYD_COMPANY_ID: "2000",
      BYD_SET_OF_BOOKS: "1000",
    });
    const filter = buildArOpenItemsFilter(config, {
      customerId: "CUST1",
      keyDate: "2026-12-31",
    });
    expect(filter).toContain("PARA_COMPANY eq '2000'");
    expect(filter).toContain("PARA_SETOFBKS eq '1000'");
    expect(filter).toContain("PARA_IM_SUB_TYPE_C eq '1'");
    expect(filter).toContain("PARA_KEYDATE eq datetime'2026-12-31T00:00:00'");
    expect(filter).toContain("PARA_CUSTOMER eq 'CUST1'");
  });

  it("omits set of books from the AR filter when it is not configured", () => {
    const filter = buildArOpenItemsFilter(parseConfig({ BYD_COMPANY_ID: "2000" }), {
      keyDate: "2026-12-31",
    });
    expect(filter).toContain("PARA_COMPANY eq '2000'");
    expect(filter).not.toContain("PARA_SETOFBKS");
    expect(filter).not.toContain("PARA_CUSTOMER");
  });

  it("omits the company filter when BYD_COMPANY_ID is not set", () => {
    const filter = buildArOpenItemsFilter(parseConfig({}), {
      keyDate: "2026-12-31",
    });
    expect(filter).not.toContain("PARA_COMPANY");
    expect(filter).not.toContain("PARA_SETOFBKS");
    expect(filter).toContain("PARA_IM_SUB_TYPE_C eq '1'");
    expect(filter).toContain("PARA_KEYDATE eq datetime'2026-12-31T00:00:00'");
  });
});
