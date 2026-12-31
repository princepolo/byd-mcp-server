#!/usr/bin/env node
import { createServer } from "node:http";
import {
  hostHeaderValidation,
  localhostHostValidation,
  localhostOriginValidation,
  originValidation,
  toNodeHandler,
} from "@modelcontextprotocol/node";
import { parseConfig } from "./config.js";
import { createBydMcpHandler } from "./http.js";
import { loadLocalEnv } from "./load-env.js";

loadLocalEnv();

const config = parseConfig();
const mcpHandler = createBydMcpHandler(config);
const nodeHandler = toNodeHandler(mcpHandler);

const localhostBind = config.httpHost === "127.0.0.1" || config.httpHost === "localhost";
const validateHost = localhostBind
  ? localhostHostValidation()
  : hostHeaderValidation([config.httpHost, "localhost", "127.0.0.1"]);
const validateOrigin = localhostBind
  ? localhostOriginValidation()
  : originValidation([config.httpHost, "localhost", "127.0.0.1"]);

const server = createServer((req, res) => {
  const url = req.url ?? "/";

  if (req.method === "GET" && (url === "/healthz" || url === "/health")) {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ status: "ok", accessMode: config.accessMode }));
    return;
  }

  if (url === "/mcp" || url.startsWith("/mcp?")) {
    if (!validateHost(req, res) || !validateOrigin(req, res)) {
      return;
    }
    void nodeHandler(req, res);
    return;
  }

  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "Not found. MCP endpoint is POST /mcp." }));
});

server.listen(config.httpPort, config.httpHost, () => {
  process.stderr.write(
    `byd-mcp-server listening on http://${config.httpHost}:${config.httpPort}/mcp (access mode ${config.accessMode})\n`,
  );
});

async function shutdown(): Promise<void> {
  await mcpHandler.close();
  server.close();
}

process.on("SIGINT", () => {
  void shutdown();
});
process.on("SIGTERM", () => {
  void shutdown();
});
