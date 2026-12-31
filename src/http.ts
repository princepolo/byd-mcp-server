import { createMcpHandler } from "@modelcontextprotocol/server";
import type { BydConfig } from "./config.js";
import { createBydMcpServer } from "./mcp/server.js";

export function createBydMcpHandler(config: BydConfig) {
  return createMcpHandler(() => createBydMcpServer(config), {
    responseMode: "json",
  });
}
