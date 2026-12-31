import type { BydConfig } from "../config.js";
import { requireFinancials, requireTenant } from "../config.js";
import type { ODataClient } from "../odata/client.js";
import { analyticsQueryUrl, eqFilter } from "../odata/urls.js";

export const AR_OPEN_ITEM_SELECT = [
  "CBUS_PART_UUID",
  "TBUS_PART_UUID",
  "FCCRL_CURRLIT",
  "CCOMPANY_UUID",
  "TCOMPANY_UUID",
  "CIM_DUN_LEVEL",
  "CSP_CDT_M_DATE",
  "CSP_CDT_F_DATE",
  "FCOPEN_CURRLIT",
  "CFISCAL_YEAR_ID",
  "CACC_PERIOD_ID",
  "CPOSTING_DATE",
  "COED_PARTNER_C",
  "COED_REF_F_ID",
  "COED_OBJ_TC_C",
  "TOED_OBJ_TC_C",
  "COED_CREA_DATE",
  "CIM_OP_IT_STAT",
  "TIM_OP_IT_STAT",
  "KCCRL_CURRLIT",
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
  const partner = query.customerId ? eqFilter("COED_PARTNER_C", query.customerId) : "COED_PARTNER_C eq '*'";
  return [
    eqFilter("PARA_COMPANY", companyId),
    eqFilter("PARA_SETOFBKS", setOfBooks),
    "PARA_IM_SUB_TYPE_C eq '1'",
    `PARA_KEYDATE eq datetime'${keyDate}'`,
    partner,
  ].join(" and ");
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
      orderby: "COED_PARTNER_C desc",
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
