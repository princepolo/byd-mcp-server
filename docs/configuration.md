# Configuration

The server reads configuration from environment variables only. Copy [`.env.example`](../.env.example) to `.env` for local use. Do not commit `.env`, real passwords, or other tenant values. See [AGENTS.md](../AGENTS.md).

## Required for live ByD reads

| Variable | Purpose |
| --- | --- |
| `BYD_HOST` | Tenant hostname, for example `my123456.sapbydesign.com` or `my123456-sso.sapbydesign.com`. Do not include `https://` or a path. |
| `BYD_USERNAME` | Dedicated ByD business user. |
| `BYD_PASSWORD` | Password for that user. |

## Optional for AR open items

| Variable | Purpose |
| --- | --- |
| `BYD_COMPANY_ID` | Company ID used as `PARA_COMPANY` when configured. Without it, the open-items query does not filter by company. Partner-demo `1000` is not a default. |
| `BYD_SET_OF_BOOKS` | Set of books used as `PARA_SETOFBKS` when configured. Leave empty rather than inventing a value. Partner-demo `7000` is not a default. Report `$metadata` still marks `PARA_SETOFBKS` mandatory, so an empty result can mean the tenant needs this value. |

## Access mode and service names

| Variable | Default | Purpose |
| --- | --- | --- |
| `BYD_ACCESS_MODE` | `readonly` | v1 registers GET tools only. `readwrite` is reserved for a later profile. |
| `BYD_LANGUAGE` | `en` | `sap-language` query value. |
| `BYD_SERVICE_CUSTOMER` | `khcustomer` | Accounts master-data service. |
| `BYD_SERVICE_SUPPLIER` | `khsupplier` | Supplier service. |
| `BYD_SERVICE_PURCHASE_ORDER` | `khpurchaseorder` | Purchase-order service. |
| `BYD_SERVICE_CUSTOMER_CONTRACT` | `khcontract` | Customer-contract service. Root collection is `CustomerContractCollection`. |
| `BYD_OPEN_ITEMS_AR_SERVICE` | `ana_businessanalytics_analytics.svc` | AR analytics container. Override with `fin_receivablesar_analytics.svc` when that work-center service is the assigned path. |
| `BYD_OPEN_ITEMS_AR_REPORT` | `FINGLAU08_Q0002` | AR open-items report ID. |

v1 reads these separate services. Override the `kh*` names after a tenant publishes renamed read-only services such as `bydmcp_customer_ro`. A combined customer/supplier/PO/contract endpoint is out of scope for this release.

## HTTP bind

| Variable | Default | Purpose |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Local bind address. |
| `PORT` | `3000` | Local port. |

## Auth assumption

Docs assume a dedicated business user with HTTP Basic auth. Analytics OData is documented by SAP as business-user only. Communication users are out of scope until they are proven on the target tenant.

Every AR open-items query sends an explicit `$select` with a small set of characteristics and key figures. Without `$select`, ByD can reject the report with `TOO_MANY_DRILL_DOWN_OBJECTS`. When `BYD_COMPANY_ID` is set, the query also filters `PARA_COMPANY`.

The MCP caller never receives ByD credentials. A later AWS deploy still needs its own caller authentication in front of the MCP URL.
