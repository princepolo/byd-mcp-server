import type { BydConfig } from "../config.js";
import { boundPage, type PageRequest } from "./paging.js";

export interface ODataQuery extends PageRequest {
  filter?: string | undefined;
  select?: string[] | undefined;
  expand?: string[] | undefined;
  orderby?: string | undefined;
  inlineCount?: boolean | undefined;
  language?: string | undefined;
}

export function customServiceRoot(host: string, serviceName: string): string {
  return `https://${host}/sap/byd/odata/cust/v1/${encodePathSegment(serviceName)}`;
}

export function analyticsServiceRoot(host: string, serviceName: string): string {
  const normalized = serviceName.endsWith(".svc") ? serviceName : `${serviceName}.svc`;
  return `https://${host}/sap/byd/odata/${encodePathSegment(normalized)}`;
}

export function customMetadataUrl(host: string, serviceName: string, language?: string): string {
  return appendQuery(`${customServiceRoot(host, serviceName)}/$metadata`, {
    language,
  });
}

export function analyticsMetadataUrl(
  host: string,
  serviceName: string,
  reportId: string,
  language?: string,
): string {
  return appendQuery(`${analyticsServiceRoot(host, serviceName)}/$metadata`, {
    extra: {
      entityset: analyticsEntitySet(reportId),
      "sap-label": "true",
    },
    language,
  });
}

export function customCollectionUrl(
  host: string,
  serviceName: string,
  entitySet: string,
  query: ODataQuery = {},
): string {
  return appendQuery(
    `${customServiceRoot(host, serviceName)}/${encodePathSegment(entitySet)}`,
    { query, language: query.language },
  );
}

export function analyticsQueryUrl(
  host: string,
  serviceName: string,
  reportId: string,
  query: ODataQuery = {},
): string {
  return appendQuery(
    `${analyticsServiceRoot(host, serviceName)}/${analyticsEntitySet(reportId)}`,
    { query, language: query.language },
  );
}

export function analyticsEntitySet(reportId: string): string {
  return `RP${reportId}QueryResults`;
}

export function escapeODataString(value: string): string {
  return value.replaceAll("'", "''");
}

export function eqFilter(field: string, value: string): string {
  return `${field} eq '${escapeODataString(value)}'`;
}

export function substringFilter(field: string, value: string): string {
  return `substringof('${escapeODataString(value)}', ${field})`;
}

export function andFilters(filters: Array<string | undefined>): string | undefined {
  const present = filters.filter((filter): filter is string => Boolean(filter));
  if (present.length === 0) {
    return undefined;
  }
  return present.join(" and ");
}

export function languageFromConfig(config: BydConfig): string {
  return config.language;
}

function encodePathSegment(value: string): string {
  return encodeURIComponent(value).replaceAll("%2E", ".");
}

function appendQuery(
  base: string,
  options: {
    query?: ODataQuery;
    extra?: Record<string, string>;
    language?: string | undefined;
  },
): string {
  const params = new URLSearchParams();
  params.set("$format", "json");

  if (options.language) {
    params.set("sap-language", options.language);
  }

  if (options.extra) {
    for (const [key, value] of Object.entries(options.extra)) {
      params.set(key, value);
    }
  }

  const query = options.query;
  if (query) {
    const page = boundPage(query);
    params.set("$top", String(page.top));
    if (page.skip > 0) {
      params.set("$skip", String(page.skip));
    }
    if (query.filter) {
      params.set("$filter", query.filter);
    }
    if (query.select && query.select.length > 0) {
      params.set("$select", query.select.join(","));
    }
    if (query.expand && query.expand.length > 0) {
      params.set("$expand", query.expand.join(","));
    }
    if (query.orderby) {
      params.set("$orderby", query.orderby);
    }
    if (query.inlineCount) {
      params.set("$inlinecount", "allpages");
    }
  }

  return `${base}?${params.toString().replaceAll("+", "%20")}`;
}
