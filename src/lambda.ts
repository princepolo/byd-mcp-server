import { parseConfig } from "./config.js";
import { createBydMcpHandler } from "./http.js";

interface LambdaHttpEvent {
  version?: string;
  rawPath?: string;
  path?: string;
  rawQueryString?: string;
  headers?: Record<string, string | undefined>;
  requestContext?: {
    http?: {
      method?: string;
      path?: string;
    };
    domainName?: string;
  };
  httpMethod?: string;
  body?: string | null;
  isBase64Encoded?: boolean;
}

interface LambdaHttpResult {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
  isBase64Encoded: boolean;
}

const config = parseConfig();
const mcpHandler = createBydMcpHandler(config);

export async function handler(event: LambdaHttpEvent): Promise<LambdaHttpResult> {
  const method = event.requestContext?.http?.method ?? event.httpMethod ?? "GET";
  const path = event.rawPath ?? event.requestContext?.http?.path ?? event.path ?? "/";
  const host = event.headers?.host ?? event.requestContext?.domainName ?? "localhost";
  const query = event.rawQueryString ? `?${event.rawQueryString}` : "";
  const url = `https://${host}${path}${query}`;

  if (method === "GET" && (path === "/healthz" || path === "/health")) {
    return jsonResponse(200, { status: "ok", accessMode: config.accessMode });
  }

  const headers = new Headers();
  for (const [key, value] of Object.entries(event.headers ?? {})) {
    if (value !== undefined) {
      headers.set(key, value);
    }
  }

  const body = decodeBody(event);
  const requestInit: RequestInit = { method, headers };
  if (body !== undefined) {
    requestInit.body = body;
  }
  const request = new Request(url, requestInit);

  const response =
    path === "/mcp" || path.startsWith("/mcp")
      ? await mcpHandler.fetch(request)
      : new Response(JSON.stringify({ error: "Not found. MCP endpoint is POST /mcp." }), {
          status: 404,
          headers: { "content-type": "application/json" },
        });

  return {
    statusCode: response.status,
    headers: Object.fromEntries(response.headers.entries()),
    body: await response.text(),
    isBase64Encoded: false,
  };
}

function decodeBody(event: LambdaHttpEvent): string | undefined {
  if (event.body === undefined || event.body === null || event.body === "") {
    return undefined;
  }
  return event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : event.body;
}

function jsonResponse(statusCode: number, payload: unknown): LambdaHttpResult {
  return {
    statusCode,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    isBase64Encoded: false,
  };
}
