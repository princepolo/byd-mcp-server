import { requireTenant, type BydConfig } from "../config.js";
import { assertGetOnly } from "./guard.js";
import { unwrapODataPayload } from "./mapper.js";

export interface ODataClientOptions {
  fetchImpl?: typeof fetch;
}

export class BydHttpError extends Error {
  readonly status: number;
  readonly url: string;

  constructor(status: number, url: string, message: string) {
    super(message);
    this.name = "BydHttpError";
    this.status = status;
    this.url = url;
  }
}

export class ODataClient {
  private readonly config: BydConfig;
  private readonly fetchImpl: typeof fetch;

  constructor(config: BydConfig, options: ODataClientOptions = {}) {
    this.config = config;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async getJson(url: string): Promise<unknown> {
    const response = await this.request("GET", url);
    const text = await response.text();
    if (!text) {
      return null;
    }

    try {
      return unwrapODataPayload(JSON.parse(text) as unknown);
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new BydHttpError(
          response.status,
          url,
          "ByD returned a non-JSON response. Confirm the service is active and $format=json is accepted.",
        );
      }
      throw error;
    }
  }

  async getMetadata(url: string): Promise<{ ok: boolean; status: number }> {
    const response = await this.request("GET", url, "application/xml");
    return { ok: response.ok, status: response.status };
  }

  async request(method: string, url: string, accept = "application/json"): Promise<Response> {
    assertGetOnly(method);
    const tenant = requireTenant(this.config);
    const authorization = Buffer.from(`${tenant.username}:${tenant.password}`, "utf8").toString(
      "base64",
    );

    const response = await this.fetchImpl(url, {
      method: "GET",
      headers: {
        Accept: accept,
        Authorization: `Basic ${authorization}`,
      },
    });

    if (!response.ok) {
      throw new BydHttpError(response.status, redactUrl(url), await readErrorMessage(response));
    }

    return response;
  }
}

async function readErrorMessage(response: Response): Promise<string> {
  const fallback = bydStatusMessage(response.status);
  try {
    const text = await response.text();
    if (!text) {
      return fallback;
    }
    try {
      const parsed = JSON.parse(text) as {
        error?: { message?: { value?: string } | string };
      };
      const message = parsed.error?.message;
      if (typeof message === "string" && message.trim()) {
        return `${fallback} ${message}`;
      }
      if (message && typeof message === "object" && message.value) {
        return `${fallback} ${message.value}`;
      }
    } catch {
      const snippet = text.replace(/\s+/g, " ").slice(0, 240);
      return snippet ? `${fallback} ${snippet}` : fallback;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function bydStatusMessage(status: number): string {
  if (status === 401) {
    return "ByD rejected the credentials (HTTP 401). Check BYD_USERNAME and BYD_PASSWORD.";
  }
  if (status === 403) {
    return "ByD denied access (HTTP 403). Check the business user's work-center rights and that the OData service is activated.";
  }
  if (status === 404) {
    return "ByD returned HTTP 404. Check the hostname, service name, and that the custom OData service is activated.";
  }
  return `ByD request failed with HTTP ${status}.`;
}

function redactUrl(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.username = "";
    parsed.password = "";
    return parsed.toString();
  } catch {
    return url;
  }
}
