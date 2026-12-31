import type { BydConfig } from "../config.js";
import { requireTenant } from "../config.js";
import type { ODataClient } from "../odata/client.js";
import { andFilters, customCollectionUrl, eqFilter } from "../odata/urls.js";
import { asRecord, asResults } from "./result.js";

const CONTRACT_COLLECTION = "CustomerContractCollection";

const CONTRACT_SELECT = ["ObjectID", "UUID", "ID", "BuyerID"];

const CONTRACT_EXPAND = [
  "CustomerContractInvoiceSchedule/CustomerContractToBeScheduledItem",
];

export async function searchCustomerContracts(
  client: ODataClient,
  config: BydConfig,
  input: { id?: string; customerId?: string; top?: number; skip?: number },
): Promise<unknown> {
  const { host } = requireTenant(config);
  const url = customCollectionUrl(host, config.services.customerContract, CONTRACT_COLLECTION, {
    filter: andFilters([
      input.id ? eqFilter("ID", input.id) : undefined,
      input.customerId ? eqFilter("BuyerID", input.customerId) : undefined,
    ]),
    select: CONTRACT_SELECT,
    top: input.top,
    skip: input.skip,
    inlineCount: true,
    language: config.language,
  });
  return client.getJson(url);
}

export async function getCustomerContract(
  client: ODataClient,
  config: BydConfig,
  id: string,
): Promise<unknown> {
  const { host } = requireTenant(config);
  const url = customCollectionUrl(host, config.services.customerContract, CONTRACT_COLLECTION, {
    filter: eqFilter("ID", id),
    expand: CONTRACT_EXPAND,
    top: 1,
    language: config.language,
  });
  const payload = await client.getJson(url);
  const results = asResults(payload);
  if (results.length === 0) {
    throw new Error(`No customer contract found for ID ${id}.`);
  }
  return compactContract(results[0] ?? {});
}

export function compactContract(row: Record<string, unknown>): Record<string, unknown> {
  const compact: Record<string, unknown> = {
    ID: row.ID,
    UUID: row.UUID,
    BuyerID: row.BuyerID,
  };

  const schedule = compactSchedule(row.CustomerContractInvoiceSchedule);
  if (schedule) {
    compact.CustomerContractInvoiceSchedule = schedule;
  }
  return compact;
}

function compactSchedule(value: unknown): Record<string, unknown> | undefined {
  const schedule = asRecord(value);
  if (!schedule) {
    return undefined;
  }

  const compact: Record<string, unknown> = {};
  if (typeof schedule.LifeCycleStatusCode === "string" && schedule.LifeCycleStatusCode.length > 0) {
    compact.LifeCycleStatusCode = schedule.LifeCycleStatusCode;
  }

  const items = nestedRows(schedule.CustomerContractToBeScheduledItem).map(compactScheduleItem);
  if (items.length > 0) {
    compact.CustomerContractToBeScheduledItem = items;
  }

  return Object.keys(compact).length > 0 ? compact : undefined;
}

function compactScheduleItem(row: Record<string, unknown>): Record<string, unknown> {
  return {
    ID: row.ID,
    StartDate: row.StartDate,
    EndDate: row.EndDate,
    LifeCycleStatusCode: row.LifeCycleStatusCode,
    QuantityTypeCode: row.QuantityTypeCode,
    Amount: row.Amount,
    currencyCode: row.currencyCode,
    InvoiceScheduleTypeCode: row.InvoiceScheduleTypeCode,
  };
}

function nestedRows(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.filter((row): row is Record<string, unknown> => Boolean(asRecord(row)));
  }
  const record = asRecord(value);
  if (record && Array.isArray(record.results)) {
    return record.results.filter((row): row is Record<string, unknown> => Boolean(asRecord(row)));
  }
  return [];
}
