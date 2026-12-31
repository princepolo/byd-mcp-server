import type { BydConfig } from "../config.js";
import { requireTenant } from "../config.js";
import type { ODataClient } from "../odata/client.js";
import { andFilters, customCollectionUrl, eqFilter } from "../odata/urls.js";
import { asResults } from "./result.js";

const PO_SELECT = [
  "ObjectID",
  "UUID",
  "ID",
  "LifeCycleStatusCode",
  "DeliveryStatusCode",
  "InvoicingStatusCode",
  "AcknowledgmentStatusCode",
  "CurrencyCode",
  "TotalNetAmount",
  "TotalGrossAmount",
  "CreationDateTime",
  "LastChangeDateTime",
];

const PO_EXPAND = ["Item", "Supplier/SupplierName"];

export async function searchPurchaseOrders(
  client: ODataClient,
  config: BydConfig,
  input: { id?: string; lifeCycleStatus?: string; top?: number; skip?: number },
): Promise<unknown> {
  const { host } = requireTenant(config);
  const url = customCollectionUrl(host, config.services.purchaseOrder, "PurchaseOrderCollection", {
    filter: andFilters([
      input.id ? eqFilter("ID", input.id) : undefined,
      input.lifeCycleStatus ? eqFilter("LifeCycleStatusCode", input.lifeCycleStatus) : undefined,
    ]),
    select: PO_SELECT,
    top: input.top,
    skip: input.skip,
    inlineCount: true,
    language: config.language,
  });
  return client.getJson(url);
}

export async function getPurchaseOrder(
  client: ODataClient,
  config: BydConfig,
  id: string,
): Promise<unknown> {
  const { host } = requireTenant(config);
  const url = customCollectionUrl(host, config.services.purchaseOrder, "PurchaseOrderCollection", {
    filter: eqFilter("ID", id),
    expand: PO_EXPAND,
    top: 1,
    language: config.language,
  });
  const payload = await client.getJson(url);
  const results = asResults(payload);
  if (results.length === 0) {
    throw new Error(`No purchase order found for ID ${id}.`);
  }
  return results[0];
}
