import type { BydConfig } from "../config.js";
import type { ODataClient } from "../odata/client.js";
import { listArOpenItems, type OpenItemsQuery } from "./open-items.js";
import { asResults, numberField, stringField } from "./result.js";

export interface ReceivablesAccount {
  customerId: string;
  customerName: string | undefined;
  businessPartnerUuid: string | undefined;
  openItemCount: number;
  openAmount: number;
  currency: string | undefined;
}

export async function listReceivablesCustomerAccounts(
  client: ODataClient,
  config: BydConfig,
  query: OpenItemsQuery,
): Promise<{ accounts: ReceivablesAccount[]; source: string }> {
  const payload = await listArOpenItems(client, config, {
    ...query,
    top: query.top ?? 100,
  });
  return {
    accounts: groupReceivablesAccounts(asResults(payload), query.customerId),
    source: "FINGLAU08_Q0002",
  };
}

export async function getReceivablesCustomerAccount(
  client: ODataClient,
  config: BydConfig,
  customerId: string,
  query: Omit<OpenItemsQuery, "customerId"> = {},
): Promise<{ account: ReceivablesAccount; openItems: Record<string, unknown>[] }> {
  const payload = await listArOpenItems(client, config, {
    ...query,
    customerId,
    top: query.top ?? 100,
  });
  const openItems = asResults(payload).filter((row) => matchesCustomer(row, customerId));
  const accounts = groupReceivablesAccounts(openItems, customerId);
  const account = accounts[0];
  if (!account) {
    throw new Error(`No receivables customer account found for ${customerId} on the AR open-items report.`);
  }
  return { account, openItems };
}

export function groupReceivablesAccounts(
  rows: Record<string, unknown>[],
  customerId?: string,
): ReceivablesAccount[] {
  const grouped = new Map<string, ReceivablesAccount>();

  for (const row of rows) {
    if (customerId && !matchesCustomer(row, customerId)) {
      continue;
    }
    const id =
      stringField(row, "COED_PARTNER_C") ??
      stringField(row, "TBUS_PART_UUID") ??
      stringField(row, "CBUS_PART_UUID");
    if (!id) {
      continue;
    }

    const current = grouped.get(id) ?? {
      customerId: id,
      customerName: stringField(row, "TBUS_PART_UUID"),
      businessPartnerUuid: stringField(row, "CBUS_PART_UUID"),
      openItemCount: 0,
      openAmount: 0,
      currency: stringField(row, "RCOPEN_CURRLIT") ?? stringField(row, "FCCRL_CURRLIT"),
    };
    current.openItemCount += 1;
    current.openAmount += numberField(row, "KCOPEN_CURRLIT") ?? 0;
    grouped.set(id, current);
  }

  return [...grouped.values()];
}

function matchesCustomer(row: Record<string, unknown>, customerId: string): boolean {
  return (
    stringField(row, "COED_PARTNER_C") === customerId ||
    stringField(row, "TBUS_PART_UUID") === customerId ||
    stringField(row, "CBUS_PART_UUID") === customerId
  );
}
