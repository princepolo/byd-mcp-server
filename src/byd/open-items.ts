import type { BydConfig } from "../config.js";
import { requireFinancials, requireTenant } from "../config.js";
import type { ODataClient } from "../odata/client.js";
import { analyticsQueryUrl, eqFilter } from "../odata/urls.js";

// Small characteristic + key-figure set from RPFINGLAU08_Q0002 $metadata.
// The report rejects an unbounded drill-down with TOO_MANY_DRILL_DOWN_OBJECTS.
export const AR_OPEN_ITEM_SELECT = [
  "CBUS_PART_UUID",
  "TBUS_PART_UUID",
  "CCOMPANY_UUID",
  "TCOMPANY_UUID",
  "CIM_OP_IT_STAT",
  "TIM_OP_IT_STAT",
  "CPOSTING_DATE",
  "COED_REF_F_ID",
  "CSP_CDT_F_DATE",
  "KCOPEN_CURRLIT",
  "RCOPEN_CURRLIT",
];

export interface OpenItemsQuery {
  customerId?: string | undefined;
  keyDate?: string | undefined;
  top?: number | undefined;
  skip?: number | undefined;
}

export function buildArOpenItemsFilter(config: BydConfig, query: OpenItemsQuery): string {
  const { companyId, setOfBooks } = requireFinancials(config);
  const keyDate = normalizeKeyDate(query.keyDate);
  const filters: string[] = [];
  if (companyId) {
    filters.push(eqFilter("PARA_COMPANY", companyId));
  }
  if (setOfBooks) {
    filters.push(eqFilter("PARA_SETOFBKS", setOfBooks));
  }
  filters.push("PARA_IM_SUB_TYPE_C eq '1'");
  filters.push(`PARA_KEYDATE eq datetime'${keyDate}'`);
  if (query.customerId) {
    filters.push(eqFilter("PARA_CUSTOMER", query.customerId));
  }
  return filters.join(" and ");
}

export async function listArOpenItems(
  client: ODataClient,
  config: BydConfig,
  query: OpenItemsQuery,
): Promise<unknown> {
  const { host } = requireTenant(config);
  const url = analyticsQueryUrl(
    host,
    config.services.openItemsArService,
    config.services.openItemsArReport,
    {
      filter: buildArOpenItemsFilter(config, query),
      select: AR_OPEN_ITEM_SELECT,
      top: query.top,
      skip: query.skip,
      inlineCount: true,
      orderby: "CBUS_PART_UUID desc",
      language: config.language,
    },
  );
  return client.getJson(url);
}

export function normalizeKeyDate(value: string | undefined): string {
  if (!value) {
    return `${new Date().toISOString().slice(0, 10)}T00:00:00`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return `${value}T00:00:00`;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(value)) {
    return value;
  }
  throw new Error("keyDate must be YYYY-MM-DD or YYYY-MM-DDTHH:MM:SS.");
}
