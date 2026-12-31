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
  const payload = await listArOpenItems(
    client,
    config,
    {
      ...query,
      top: query.top ?? 100,
    },
    { detail: true },
  );
  return {
    accounts: groupReceivablesAccounts(asResults(payload), query.customerId),
    source: "FINDUEU04_Q0009",
  };
}

export async function getReceivablesCustomerAccount(
  client: ODataClient,
  config: BydConfig,
  customerId: string,
  query: Omit<OpenItemsQuery, "customerId"> = {},
): Promise<{ account: ReceivablesAccount | null; openItems: Record<string, unknown>[] }> {
  const payload = await listArOpenItems(
    client,
    config,
    {
      ...query,
      customerId,
      top: query.top ?? 100,
    },
    { detail: true },
  );
  const openItems = asResults(payload).filter((row) => matchesCustomer(row, customerId));
  const accounts = groupReceivablesAccounts(openItems, customerId);
  return { account: accounts[0] ?? null, openItems };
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
      stringField(row, "CIM_BP_UUID") ??
      stringField(row, "TIM_BP_UUID") ??
      stringField(row, "CIM_B_BTD_ID");
    if (!id) {
      continue;
    }

    const current = grouped.get(id) ?? {
      customerId: id,
      customerName: stringField(row, "TIM_BP_UUID"),
      businessPartnerUuid: stringField(row, "CIM_BP_UUID"),
      openItemCount: 0,
      openAmount: 0,
      currency: stringField(row, "RCOPEN_ITEM_AMOUNT"),
    };
    current.openItemCount += 1;
    current.openAmount += numberField(row, "KCOPEN_ITEM_AMOUNT") ?? 0;
    grouped.set(id, current);
  }

  return [...grouped.values()];
}

function matchesCustomer(row: Record<string, unknown>, customerId: string): boolean {
  return (
    stringField(row, "CIM_BP_UUID") === customerId ||
    stringField(row, "TIM_BP_UUID") === customerId ||
    stringField(row, "CIM_B_BTD_ID") === customerId
  );
}
