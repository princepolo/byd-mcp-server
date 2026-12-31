import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { getCustomerContract, searchCustomerContracts } from "../byd/contracts.js";
import { getCustomerAccount, searchCustomerAccounts } from "../byd/customers.js";
import { healthCheck } from "../byd/health.js";
import { listArOpenItems } from "../byd/open-items.js";
import { getPurchaseOrder, searchPurchaseOrders } from "../byd/purchase-orders.js";
import {
  getReceivablesCustomerAccount,
  listReceivablesCustomerAccounts,
} from "../byd/receivables.js";
import { runTool } from "../byd/result.js";
import { getSupplier, searchSuppliers } from "../byd/suppliers.js";
import type { BydConfig } from "../config.js";
import { ODataClient } from "../odata/client.js";

const pageFields = {
  top: z.number().int().min(1).max(100).optional().describe("Page size. Default 20, maximum 100."),
  skip: z.number().int().min(0).optional().describe("Number of rows to skip."),
};

export function createBydMcpServer(config: BydConfig, client = new ODataClient(config)): McpServer {
  const server = new McpServer({
    name: "byd-mcp-server",
    version: "0.1.0",
  });

  server.registerTool(
    "health_check",
    {
      description:
        "Report server configuration and, when tenant credentials are present, GET $metadata for the configured ByD services.",
      inputSchema: z.object({}),
    },
    async () => runTool(() => healthCheck(client, config)),
  );

  server.registerTool(
    "search_customer_accounts",
    {
      description:
        "Search ByD Accounts master data from the customer OData service (CustomerCollection). This is khcustomer / BPM_ACCOUNTS, not receivables customer accounts.",
      inputSchema: z.object({
        internalId: z.string().optional().describe("Exact customer InternalID."),
        nameContains: z
          .string()
          .optional()
          .describe("Substring match on BusinessPartnerFormattedName. Some tenants may reject substringof."),
        ...pageFields,
      }),
    },
    async (input) => runTool(() => searchCustomerAccounts(client, config, input)),
  );

  server.registerTool(
    "get_customer_account",
    {
      description:
        "Get one ByD customer account by InternalID, including address, email, and tax numbers.",
      inputSchema: z.object({
        internalId: z.string().describe("Customer InternalID."),
      }),
    },
    async ({ internalId }) => runTool(() => getCustomerAccount(client, config, internalId)),
  );

  server.registerTool(
    "search_suppliers",
    {
      description: "Search ByD suppliers from SupplierCollection.",
      inputSchema: z.object({
        internalId: z.string().optional().describe("Exact supplier InternalID."),
        nameContains: z.string().optional().describe("Substring match on BusinessPartnerFormattedName."),
        ...pageFields,
      }),
    },
    async (input) => runTool(() => searchSuppliers(client, config, input)),
  );

  server.registerTool(
    "get_supplier",
    {
      description: "Get one supplier by InternalID, including address, tax, and purchasing data.",
      inputSchema: z.object({
        internalId: z.string().describe("Supplier InternalID."),
      }),
    },
    async ({ internalId }) => runTool(() => getSupplier(client, config, internalId)),
  );

  server.registerTool(
    "search_purchase_orders",
    {
      description: "Search purchase orders from PurchaseOrderCollection.",
      inputSchema: z.object({
        id: z.string().optional().describe("Exact purchase order ID."),
        lifeCycleStatus: z.string().optional().describe("LifeCycleStatusCode filter."),
        ...pageFields,
      }),
    },
    async (input) => runTool(() => searchPurchaseOrders(client, config, input)),
  );

  server.registerTool(
    "get_purchase_order",
    {
      description: "Get one purchase order by ID, including items and supplier name.",
      inputSchema: z.object({
        id: z.string().describe("Purchase order ID."),
      }),
    },
    async ({ id }) => runTool(() => getPurchaseOrder(client, config, id)),
  );

  server.registerTool(
    "list_ar_open_items",
    {
      description:
        "List accounts-receivable open items from analytics report FINGLAU08_Q0002. Company and set of books are sent only when BYD_COMPANY_ID and BYD_SET_OF_BOOKS are configured. AP open items are out of scope.",
      inputSchema: z.object({
        customerId: z
          .string()
          .optional()
          .describe("Optional customer ID. Maps to PARA_CUSTOMER on the AR open-items report."),
        keyDate: z.string().optional().describe("As-of date, YYYY-MM-DD. Defaults to today."),
        ...pageFields,
      }),
    },
    async (input) => runTool(() => listArOpenItems(client, config, input)),
  );

  server.registerTool(
    "list_receivables_customer_accounts",
    {
      description:
        "List receivables customer accounts derived from the AR open-items report. This is not ByD Accounts master data.",
      inputSchema: z.object({
        customerId: z.string().optional().describe("Optional customer / partner ID."),
        keyDate: z.string().optional().describe("As-of date, YYYY-MM-DD. Defaults to today."),
        ...pageFields,
      }),
    },
    async (input) => runTool(() => listReceivablesCustomerAccounts(client, config, input)),
  );

  server.registerTool(
    "get_receivables_customer_account",
    {
      description:
        "Get one receivables customer account and its AR open items from report FINGLAU08_Q0002.",
      inputSchema: z.object({
        customerId: z.string().describe("Customer / partner ID used on the AR open-items report."),
        keyDate: z.string().optional().describe("As-of date, YYYY-MM-DD. Defaults to today."),
        top: pageFields.top,
      }),
    },
    async ({ customerId, keyDate, top }) =>
      runTool(() => getReceivablesCustomerAccount(client, config, customerId, { keyDate, top })),
  );

  server.registerTool(
    "search_customer_contracts",
    {
      description:
        "Search customer contracts from CustomerContractCollection on the configured khcontract service.",
      inputSchema: z.object({
        id: z.string().optional().describe("Exact customer contract ID."),
        customerId: z.string().optional().describe("Exact buyer / customer ID (BuyerID)."),
        ...pageFields,
      }),
    },
    async (input) => runTool(() => searchCustomerContracts(client, config, input)),
  );

  server.registerTool(
    "get_customer_contract",
    {
      description:
        "Get one customer contract by ID, including invoice-schedule items when the tenant exposes them.",
      inputSchema: z.object({
        id: z.string().describe("Customer contract ID."),
      }),
    },
    async ({ id }) => runTool(() => getCustomerContract(client, config, id)),
  );

  return server;
}
