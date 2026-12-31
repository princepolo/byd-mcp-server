import {
  financialsConfigured,
  publicConfigView,
  tenantConfigured,
  type BydConfig,
} from "../config.js";
import type { ODataClient } from "../odata/client.js";
import { analyticsMetadataUrl, customMetadataUrl } from "../odata/urls.js";

export async function healthCheck(client: ODataClient, config: BydConfig): Promise<unknown> {
  const summary = {
    status: "ok",
    accessMode: config.accessMode,
    readOnly: true,
    config: publicConfigView(config),
    tenantReachable: false,
    checks: [] as Array<Record<string, unknown>>,
  };

  if (!tenantConfigured(config) || !config.host) {
    return {
      ...summary,
      status: "degraded",
      message:
        "Server is running, but ByD tenant credentials are not configured. Tool listing works; live reads need BYD_HOST, BYD_USERNAME, and BYD_PASSWORD.",
    };
  }

  const checks: Array<{ name: string; url: string }> = [
    {
      name: config.services.customer,
      url: customMetadataUrl(config.host, config.services.customer, config.language),
    },
    {
      name: config.services.supplier,
      url: customMetadataUrl(config.host, config.services.supplier, config.language),
    },
    {
      name: config.services.purchaseOrder,
      url: customMetadataUrl(config.host, config.services.purchaseOrder, config.language),
    },
    {
      name: `${config.services.openItemsArService}/${config.services.openItemsArReport}`,
      url: analyticsMetadataUrl(
        config.host,
        config.services.openItemsArService,
        config.services.openItemsArReport,
        config.language,
      ),
    },
  ];

  if (config.services.customerContract) {
    checks.push({
      name: config.services.customerContract,
      url: customMetadataUrl(config.host, config.services.customerContract, config.language),
    });
  }

  const results = [];
  for (const check of checks) {
    try {
      const metadata = await client.getMetadata(check.url);
      results.push({
        name: check.name,
        ok: metadata.ok,
        status: metadata.status,
      });
    } catch (error) {
      results.push({
        name: check.name,
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const tenantReachable = results.every((result) => result.ok);
  return {
    ...summary,
    status: tenantReachable ? "ok" : "degraded",
    tenantReachable,
    financialsConfigured: financialsConfigured(config),
    checks: results,
  };
}
