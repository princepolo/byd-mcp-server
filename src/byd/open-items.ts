import type { BydConfig } from "../config.js";
import { requireFinancials, requireTenant } from "../config.js";
import type { ODataClient } from "../odata/client.js";
import { analyticsQueryUrl, eqFilter } from "../odata/urls.js";

export const AR_OVERDUE_REPORT = "FINDUEU04_QICP0012";
export const AR_OPEN_ITEM_DETAIL_REPORT = "FINDUEU04_Q0009";

// Overdue Items Receivables. Always selected explicitly.
export const AR_OPEN_ITEM_SELECT = [
  "CIM_B_BTD_ID",
  "CSP_CDT_F_DATE",
  "KCOVERDUE_DAYS",
  "FCOVERDUE_DAYS",
  "KCOPEN_ITEM_AMOUNT",
  "FCOPEN_ITEM_AMOUNT",
  "UCOPEN_ITEM_AMOUNT",
  "RCOPEN_ITEM_AMOUNT",
  "KCDUN_LVL",
  "FCDUN_LVL",
];

// Details for Open Items - Customers. Used when filtering by customer or company.
export const AR_OPEN_ITEM_DETAIL_SELECT = [
  "CIM_BP_UUID",
  "TIM_BP_UUID",
  "CCOMP_UUID",
  "TCOMP_UUID",
  "CIM_B_BTD_ID",
  "CSP_CDT_F_DATE",
  "KCOPEN_ITEM_AMOUNT",
  "FCOPEN_ITEM_AMOUNT",
  "UCOPEN_ITEM_AMOUNT",
  "RCOPEN_ITEM_AMOUNT",
  "CIM_DUN_LEVEL",
];

export interface OpenItemsQuery {
  customerId?: string | undefined;
  keyDate?: string | undefined;
  top?: number | undefined;
  skip?: number | undefined;
}

export interface ArOpenItemsPlan {
  reportId: string;
  select: string[];
  filter: string;
  orderby: string;
}

export function planArOpenItemsQuery(
  config: BydConfig,
  query: OpenItemsQuery,
  options: { detail?: boolean } = {},
): ArOpenItemsPlan {
  const { companyId } = requireFinancials(config);
  const keyDate = normalizeKeyDate(query.keyDate);
  const useDetail = Boolean(options.detail || query.customerId || companyId);

  if (useDetail) {
    const filters = [
      `PARA_IN eq datetime'${keyDate}'`,
      `BYD_P_CURDATE eq datetime'${keyDate}'`,
    ];
    if (companyId) {
      filters.unshift(eqFilter("PARA_COMPANY", companyId));
    }
    if (query.customerId) {
      filters.push(eqFilter("PARA_BP_ROB_01", query.customerId));
    }
    return {
      reportId: AR_OPEN_ITEM_DETAIL_REPORT,
      select: AR_OPEN_ITEM_DETAIL_SELECT,
      filter: filters.join(" and "),
      orderby: "CIM_BP_UUID desc",
    };
  }

  const filters = [
    "PARA_TRP_ACCT_STR_02 eq '*'",
    `PARA_IN eq datetime'${keyDate}'`,
    `BYD_P_CURDATE eq datetime'${keyDate}'`,
  ];
  if (query.customerId) {
    filters.push(eqFilter("PARA_BP_STR_02", query.customerId));
  }
  return {
    reportId: config.services.openItemsArReport || AR_OVERDUE_REPORT,
    select: AR_OPEN_ITEM_SELECT,
    filter: filters.join(" and "),
    orderby: "CIM_B_BTD_ID desc",
  };
}

export function buildArOpenItemsFilter(config: BydConfig, query: OpenItemsQuery): string {
  return planArOpenItemsQuery(config, query).filter;
}

export async function listArOpenItems(
  client: ODataClient,
  config: BydConfig,
  query: OpenItemsQuery,
  options: { detail?: boolean } = {},
): Promise<unknown> {
  const { host } = requireTenant(config);
  const plan = planArOpenItemsQuery(config, query, options);
  const url = analyticsQueryUrl(host, config.services.openItemsArService, plan.reportId, {
    filter: plan.filter,
    select: plan.select,
    top: query.top,
    skip: query.skip,
    inlineCount: true,
    orderby: plan.orderby,
    language: config.language,
  });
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
