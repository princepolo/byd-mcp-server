import { describe, expect, it } from "vitest";
import {
  ConfigError,
  financialsConfigured,
  parseConfig,
  publicConfigView,
  requireFinancials,
  requireTenant,
  tenantConfigured,
} from "../src/config.js";

describe("config parsing", () => {
  it("applies read-only defaults and empty secrets", () => {
    const config = parseConfig({});
    expect(config.accessMode).toBe("readonly");
    expect(config.language).toBe("en");
    expect(config.services.customer).toBe("khcustomer");
    expect(config.services.supplier).toBe("khsupplier");
    expect(config.services.purchaseOrder).toBe("khpurchaseorder");
    expect(config.services.customerContract).toBe("khcontract");
    expect(config.services.openItemsArService).toBe("ana_businessanalytics_analytics.svc");
    expect(config.services.openItemsArReport).toBe("FINDUEU04_QICP0012");
    expect(config.host).toBeUndefined();
    expect(config.username).toBeUndefined();
    expect(config.password).toBeUndefined();
    expect(tenantConfigured(config)).toBe(false);
    expect(financialsConfigured(config)).toBe(false);
  });

  it("parses tenant settings and service-name overrides", () => {
    const config = parseConfig({
      BYD_HOST: "https://My123456-sso.sapbydesign.com/",
      BYD_USERNAME: " byd.reader ",
      BYD_PASSWORD: "not-a-real-secret",
      BYD_COMPANY_ID: "2000",
      BYD_SET_OF_BOOKS: "1000",
      BYD_LANGUAGE: "de",
      BYD_ACCESS_MODE: "readonly",
      BYD_SERVICE_CUSTOMER: "bydmcp_customer_ro",
      BYD_SERVICE_SUPPLIER: "bydmcp_supplier_ro",
      BYD_SERVICE_PURCHASE_ORDER: "bydmcp_purchaseorder_ro",
      BYD_SERVICE_CUSTOMER_CONTRACT: "bydmcp_customercontract_ro",
    });

    expect(config.host).toBe("my123456-sso.sapbydesign.com");
    expect(config.username).toBe("byd.reader");
    expect(config.password).toBe("not-a-real-secret");
    expect(config.companyId).toBe("2000");
    expect(config.setOfBooks).toBe("1000");
    expect(config.language).toBe("de");
    expect(config.services.customer).toBe("bydmcp_customer_ro");
    expect(config.services.customerContract).toBe("bydmcp_customercontract_ro");
    expect(requireTenant(config).host).toBe("my123456-sso.sapbydesign.com");
    expect(requireFinancials(config)).toEqual({ companyId: "2000", setOfBooks: "1000" });
    expect(financialsConfigured(parseConfig({ BYD_COMPANY_ID: "2000" }))).toBe(true);
    expect(requireFinancials(parseConfig({}))).toEqual({
      companyId: undefined,
      setOfBooks: undefined,
    });
  });

  it("does not leak the password in the public config view", () => {
    const view = publicConfigView(
      parseConfig({
        BYD_HOST: "my123456.sapbydesign.com",
        BYD_USERNAME: "reader",
        BYD_PASSWORD: "super-secret",
      }),
    );
    expect(JSON.stringify(view)).not.toContain("super-secret");
    expect(view.passwordConfigured).toBe(true);
  });

  it("rejects an invalid access mode and hostname path", () => {
    expect(() => parseConfig({ BYD_ACCESS_MODE: "admin" })).toThrow(ConfigError);
    expect(() => parseConfig({ BYD_HOST: "my123456.sapbydesign.com/sap/byd" })).toThrow(ConfigError);
  });

  it("requires tenant settings when a live read needs them", () => {
    const config = parseConfig({});
    expect(() => requireTenant(config)).toThrow(/BYD_HOST/);
    expect(requireFinancials(config)).toEqual({
      companyId: undefined,
      setOfBooks: undefined,
    });
  });
});
