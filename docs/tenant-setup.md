# Tenant setup

A ByD tenant is required before live reads work. This repository does not invent a hostname or credentials.

## 1. Create a dedicated business user

Create a business user used only by this MCP server. Assign at least:

- Application and User Management is needed only for the key user who uploads XML
- Business Partner Data → Accounts (`BPM_ACCOUNTS`) for customers
- Business Partner Data → Suppliers (`BPM_SUPPLIERSCENTRAL`) for suppliers
- Purchase Requests and Orders → Purchase Orders (`SRM_PURCHASEORDERS`)
- The work-center view bound to the customer-contract service `khcontract`
- Receivables, including **Overdue Items Receivables** (`FINDUEU04_QICP0012`) and **Details for Open Items - Customers** (`FINDUEU04_Q0009`)

Analytics OData is documented as business-user only. Use Basic auth with this user's ID and password.

## 2. Upload custom OData services

1. Assign work center view `ODATA_BYD_WOC_VIEW` to the key user.
2. Open **Application and User Management → OData Services → Custom OData Services**.
3. Upload [`odata/khcustomer.xml`](../odata/khcustomer.xml), [`odata/khsupplier.xml`](../odata/khsupplier.xml), and [`odata/khpurchaseorder.xml`](../odata/khpurchaseorder.xml).
4. Refresh, open each service, confirm the work-center view, leave **No Authorization Checks** unchecked, and **Activate**.

Those sample files are writable. See [`odata/README.md`](../odata/README.md) for the later read-only download path.

Customer-contract XML is not in this repository. v1 reads the existing tenant service `khcontract` (`CustomerContractCollection`). Set `BYD_SERVICE_CUSTOMER_CONTRACT` only when a tenant uses another name.

AR open items need no XML upload. Confirm the reports are assigned to a work center the business user can open. The default analytics path is `ana_businessanalytics_analytics.svc`. Company ID is optional and is sent only when known. Without `BYD_COMPANY_ID`, the default overdue-items query does not filter by company. These reports have no set-of-books parameter. Empty results are valid.

v1 uses the separate services `khcustomer`, `khsupplier`, `khpurchaseorder`, and `khcontract`. A combined endpoint is a later release.

## 3. Record tenant settings

Collect, without putting secrets in git:

- Hostname
- Company ID
- Set of books
- Business user ID
- Password, stored only in the environment or a later secret store

## 4. Smoke-test metadata

After credentials are available, from a trusted machine:

```bash
curl -u "$BYD_USERNAME:$BYD_PASSWORD" \
  "https://$BYD_HOST/sap/byd/odata/cust/v1/khcustomer/\$metadata"
```

Then start the MCP server and call `health_check`. Query the report with an explicit `$select`. Empty AR results are a valid response.
