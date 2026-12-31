# OData service XML

This folder holds the ByD custom OData service files that a tenant admin uploads.

## Files in this folder

| File | Origin | Writable in ByD? |
| --- | --- | --- |
| `khcustomer.xml` | Unmodified copy of [SAP-samples/byd-api-samples](https://github.com/SAP-samples/byd-api-samples) `Custom OData Services/khcustomer.xml` | Yes |
| `khsupplier.xml` | Unmodified copy of the same samples repo | Yes |
| `khpurchaseorder.xml` | Unmodified copy of the same samples repo | Yes |

These three files are licensed under Apache-2.0. Copyright (c) 2026 SAP SE or an SAP affiliate company. See the repository `NOTICE` and `LICENSE`.

They are ByD OData Modeler downloads. Each file contains a base64 `SERVICE_DATA_BINARY` payload. Do not hand-author or edit that payload.

## Sample XML is writable

The public sample services allow create, update, delete, and action function imports. Uploading them does **not** make the ByD endpoint read-only. This MCP server refuses non-GET calls, but a client that reuses the same ByD credentials outside MCP could still write.

A real read-only pack has to be produced on a tenant:

1. Upload the sample XML.
2. Edit each service in the OData modeler: turn create, update, and delete off; remove ACTION function imports; keep GET queries.
3. Keep the work-center view and leave **No Authorization Checks** unchecked.
4. Optionally rename the services to names such as `bydmcp_customer_ro`.
5. Download the XML from **Application and User Management → OData Services → Custom OData Services**.
6. Commit those downloaded files. Do not recreate `SERVICE_DATA_BINARY` by hand.

Until that tenant download exists, first bring-up can use the sample service names `khcustomer`, `khsupplier`, and `khpurchaseorder`, with the read-only guarantee living only in this MCP server.

## Customer contracts

The public samples do not include a customer-contract XML file, and this repository does not ship one. v1 reads the tenant service named by `BYD_SERVICE_CUSTOMER_CONTRACT`, which defaults to `khcontract`. That service exposes `CustomerContractCollection`.

## Analytics open items

AR open items use the built-in report `FINGLAU08_Q0002` on `ana_businessanalytics_analytics.svc` by default. Override `BYD_OPEN_ITEMS_AR_SERVICE` when a tenant exposes the same report on `fin_receivablesar_analytics.svc`. No custom XML upload is required for that report.
