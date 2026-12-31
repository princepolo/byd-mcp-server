# byd-mcp-server

Read-only TypeScript [MCP](https://modelcontextprotocol.io) server for one SAP Business ByDesign tenant.

The server exposes Streamable HTTP tools that issue **GET** requests only. It can search and read:

- ByD Accounts master data (`khcustomer` / `CustomerCollection`)
- Receivables customer accounts, derived from the AR open-items report
- Suppliers
- Purchase orders
- Customer contracts (`khcontract` / `CustomerContractCollection`)
- Accounts-receivable open items (`FINDUEU04_QICP0012`, with `FINDUEU04_Q0009` for customer or company filters)

v1 uses these separate custom services. A combined endpoint is planned for a later release.

## Read-only promise

v1 never sends POST, PATCH, PUT, MERGE, or DELETE to ByD. `BYD_ACCESS_MODE=readonly` is the default.

The sample XML in [`odata/`](odata/README.md) is still **writable in ByD**. A GET-only MCP server does not make those endpoints read-only. Upload a tenant-downloaded pack with writes turned off before treating the ByD services themselves as read-only.

## What works without a tenant

- Install, typecheck, unit tests, and local server start
- MCP `tools/list` and `health_check` configuration reporting
- GET-only guard, config parsing, and OData URL building

Live reads need the tenant hostname and a dedicated business user. For AR tools, company ID is sent only when `BYD_COMPANY_ID` is configured. The overdue-items reports have no set-of-books parameter. Empty AR results are valid. This repository does not contain credentials and does not call a live tenant.

## Quick start

```bash
cp .env.example .env
# fill BYD_HOST, BYD_USERNAME, BYD_PASSWORD when a tenant is available
npm install
npm test
npm run build
npm start
```

The MCP endpoint is `http://127.0.0.1:3000/mcp`. `GET /healthz` is a process health check and does not call ByD.

## Configuration

All secrets come from environment variables. See [docs/configuration.md](docs/configuration.md), [`.env.example`](.env.example), and [AGENTS.md](AGENTS.md). Do not commit real tenant values.

## Tenant setup

Upload and activate the custom OData services, then grant a dedicated business user the matching work centers. See [docs/tenant-setup.md](docs/tenant-setup.md).

## Tools

See [docs/tools.md](docs/tools.md).

## AWS

The process is a stateless Streamable HTTP server so it can later run on Lambda. Deploy is documented in [docs/deploy-aws.md](docs/deploy-aws.md) and is **not** done in this version.

## Later read/write profile

Service names and `BYD_ACCESS_MODE` are config, not hard-coded client URLs. A later profile can register write tools and point at a writable XML pack without rewriting the OData client. Write tools are not implemented in v1.

## License

Apache-2.0. Sample OData XML is copied from [SAP-samples/byd-api-samples](https://github.com/SAP-samples/byd-api-samples) with attribution in [`NOTICE`](NOTICE).
