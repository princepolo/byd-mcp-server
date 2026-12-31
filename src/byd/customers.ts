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

const CUSTOMER_SELECT = [
  "ObjectID",
  "UUID",
  "InternalID",
  "BusinessPartnerFormattedName",
  "CategoryCode",
  "LifeCycleStatusCode",
  "ABCClassificationCode",
  "CreationDateTime",
  "LastChangeDateTime",
];

const CUSTOMER_EXPAND = [
  "AddressInformation/PostalAddress",
  "AddressInformation/EMail",
  "AddressInformation/FormattedAddress",
  "TaxNumber",
];

export async function searchCustomerAccounts(
  client: ODataClient,
  config: BydConfig,
  input: { internalId?: string; nameContains?: string; top?: number; skip?: number },
): Promise<unknown> {
  const { host } = requireTenant(config);
  const url = customCollectionUrl(host, config.services.customer, "CustomerCollection", {
    filter: andFilters([
      input.internalId ? eqFilter("InternalID", input.internalId) : undefined,
      input.nameContains
        ? substringFilter("BusinessPartnerFormattedName", input.nameContains)
        : undefined,
    ]),
    select: CUSTOMER_SELECT,
    top: input.top,
    skip: input.skip,
    inlineCount: true,
    language: config.language,
  });
  return client.getJson(url);
}

export async function getCustomerAccount(
  client: ODataClient,
  config: BydConfig,
  internalId: string,
): Promise<unknown> {
  const { host } = requireTenant(config);
  const url = customCollectionUrl(host, config.services.customer, "CustomerCollection", {
    filter: eqFilter("InternalID", internalId),
    expand: CUSTOMER_EXPAND,
    top: 1,
    language: config.language,
  });
  const payload = await client.getJson(url);
  const results = asResults(payload);
  if (results.length === 0) {
    throw new Error(`No customer account found for InternalID ${internalId}.`);
  }
  return results[0];
}
