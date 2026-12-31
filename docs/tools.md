# Tools

All tools are read-only. Page size defaults to 20 and is capped at 100. There is no raw OData passthrough.

Customer accounts in this server means **both**:

- ByD Accounts master data
- Receivables customer accounts from the AR open-items report

## Health

| Tool | Purpose |
| --- | --- |
| `health_check` | Reports config. If tenant credentials exist, GET `$metadata` for configured services. Without a tenant it returns a degraded status and does not call ByD. |

## Accounts master data

| Tool | Inputs | ByD read |
| --- | --- | --- |
| `search_customer_accounts` | `internalId?`, `nameContains?`, `top?`, `skip?` | `CustomerCollection` |
| `get_customer_account` | `internalId` | `CustomerCollection` filtered by `InternalID`, with address, email, and tax expand |

## Receivables customer accounts

| Tool | Inputs | ByD read |
| --- | --- | --- |
| `list_receivables_customer_accounts` | `customerId?`, `keyDate?`, `top?`, `skip?` | Groups `FINDUEU04_Q0009` rows into customer accounts. Empty results are valid. |
| `get_receivables_customer_account` | `customerId`, `keyDate?`, `top?` | Same detail report, one customer, with open items. Empty results are valid. |

## Suppliers

| Tool | Inputs | ByD read |
| --- | --- | --- |
| `search_suppliers` | `internalId?`, `nameContains?`, `top?`, `skip?` | `SupplierCollection` |
| `get_supplier` | `internalId` | Supplier with address, tax, and purchasing data |

## Purchase orders

| Tool | Inputs | ByD read |
| --- | --- | --- |
| `search_purchase_orders` | `id?`, `lifeCycleStatus?`, `top?`, `skip?` | `PurchaseOrderCollection` |
| `get_purchase_order` | `id` | Header, items, and supplier name |

## AR open items

| Tool | Inputs | ByD read |
| --- | --- | --- |
| `list_ar_open_items` | `customerId?`, `keyDate?`, `top?`, `skip?` | `RPFINDUEU04_QICP0012QueryResults` with a fixed `$select`. Customer or company filters use `RPFINDUEU04_Q0009QueryResults`. No set-of-books parameter. Empty results are valid. |

AP open items are out of scope for v1.

## Customer contracts

| Tool | Inputs | ByD read |
| --- | --- | --- |
| `search_customer_contracts` | `id?`, `customerId?`, `top?`, `skip?` | `khcontract` / `CustomerContractCollection`, filtered by `ID` and `BuyerID` |
| `get_customer_contract` | `id` | Header plus `CustomerContractInvoiceSchedule/CustomerContractToBeScheduledItem` when present |

## Example questions

- Which customer accounts match InternalID 1000?
- Show purchase order 450001 and its items.
- List AR open items for the configured company as of today.
- Which receivables customer accounts currently have open items?
- Which customer contracts belong to buyer EXT12345679?
