import type { BydConfig } from "../config.js";
import { requireTenant } from "../config.js";
import type { ODataClient } from "../odata/client.js";
import {
  andFilters,
  customCollectionUrl,
  eqFilter,
  substringFilter,
} from "../odata/urls.js";
import { asResults } from "./result.js";

const SUPPLIER_SELECT = [
  "ObjectID",
  "UUID",
  "InternalID",
  "BusinessPartnerFormattedName",
  "LifeCycleStatusCode",
  "ABCClassificationCode",
  "CreationDateTime",
  "LastChangeDateTime",
];

const SUPPLIER_EXPAND = [
  "CurrentDefaultAddressInformation/CurrentDefaultPostalAddress",
  "CurrentDefaultAddressInformation/CurrentDefaultEMail",
  "TaxNumber",
  "PurchasingData",
];

export async function searchSuppliers(
  client: ODataClient,
  config: BydConfig,
  input: { internalId?: string; nameContains?: string; top?: number; skip?: number },
): Promise<unknown> {
  const { host } = requireTenant(config);
  const url = customCollectionUrl(host, config.services.supplier, "SupplierCollection", {
    filter: andFilters([
      input.internalId ? eqFilter("InternalID", input.internalId) : undefined,
      input.nameContains
        ? substringFilter("BusinessPartnerFormattedName", input.nameContains)
        : undefined,
    ]),
    select: SUPPLIER_SELECT,
    top: input.top,
    skip: input.skip,
    inlineCount: true,
    language: config.language,
  });
  return client.getJson(url);
}

export async function getSupplier(
  client: ODataClient,
  config: BydConfig,
  internalId: string,
): Promise<unknown> {
  const { host } = requireTenant(config);
  const url = customCollectionUrl(host, config.services.supplier, "SupplierCollection", {
    filter: eqFilter("InternalID", internalId),
    expand: SUPPLIER_EXPAND,
    top: 1,
    language: config.language,
  });
  const payload = await client.getJson(url);
  const results = asResults(payload);
  if (results.length === 0) {
    throw new Error(`No supplier found for InternalID ${internalId}.`);
  }
  return results[0];
}
