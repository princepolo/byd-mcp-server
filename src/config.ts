export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export type AccessMode = "readonly" | "readwrite";

export interface ServiceNameMap {
  customer: string;
  supplier: string;
  purchaseOrder: string;
  customerContract: string | undefined;
  openItemsArService: string;
  openItemsArReport: string;
}

export interface BydConfig {
  host: string | undefined;
  username: string | undefined;
  password: string | undefined;
  companyId: string | undefined;
  setOfBooks: string | undefined;
  language: string;
  accessMode: AccessMode;
  services: ServiceNameMap;
  httpHost: string;
  httpPort: number;
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

const ACCESS_MODES = new Set<AccessMode>(["readonly", "readwrite"]);

export function parseConfig(env: NodeJS.Dict<string> = process.env): BydConfig {
  const accessMode = parseAccessMode(env.BYD_ACCESS_MODE);
  const httpPort = parsePort(env.PORT);

  return {
    host: optionalHost(env.BYD_HOST),
    username: optionalSecret(env.BYD_USERNAME),
    password: optionalSecret(env.BYD_PASSWORD),
    companyId: optionalValue(env.BYD_COMPANY_ID),
    setOfBooks: optionalValue(env.BYD_SET_OF_BOOKS),
    language: optionalValue(env.BYD_LANGUAGE) ?? "en",
    accessMode,
    services: {
      customer: optionalValue(env.BYD_SERVICE_CUSTOMER) ?? "khcustomer",
      supplier: optionalValue(env.BYD_SERVICE_SUPPLIER) ?? "khsupplier",
      purchaseOrder: optionalValue(env.BYD_SERVICE_PURCHASE_ORDER) ?? "khpurchaseorder",
      customerContract: optionalValue(env.BYD_SERVICE_CUSTOMER_CONTRACT),
      openItemsArService:
        optionalValue(env.BYD_OPEN_ITEMS_AR_SERVICE) ?? "fin_receivablesar_analytics.svc",
      openItemsArReport: optionalValue(env.BYD_OPEN_ITEMS_AR_REPORT) ?? "FINGLAU08_Q0002",
    },
    httpHost: optionalValue(env.HOST) ?? "127.0.0.1",
    httpPort,
  };
}

export function tenantConfigured(config: BydConfig): boolean {
  return Boolean(config.host && config.username && config.password);
}

export function financialsConfigured(config: BydConfig): boolean {
  return Boolean(config.companyId && config.setOfBooks);
}

export function requireTenant(config: BydConfig): {
  host: string;
  username: string;
  password: string;
} {
  if (!config.host || !config.username || !config.password) {
    throw new ConfigError(
      "ByD tenant is not configured. Set BYD_HOST, BYD_USERNAME, and BYD_PASSWORD.",
    );
  }
  return {
    host: config.host,
    username: config.username,
    password: config.password,
  };
}

export function requireFinancials(config: BydConfig): {
  companyId: string;
  setOfBooks: string;
} {
  if (!config.companyId || !config.setOfBooks) {
    throw new ConfigError(
      "AR open items require BYD_COMPANY_ID and BYD_SET_OF_BOOKS.",
    );
  }
  return {
    companyId: config.companyId,
    setOfBooks: config.setOfBooks,
  };
}

export function publicConfigView(config: BydConfig): Record<string, unknown> {
  return {
    host: config.host ?? null,
    usernameConfigured: Boolean(config.username),
    passwordConfigured: Boolean(config.password),
    companyId: config.companyId ?? null,
    setOfBooks: config.setOfBooks ?? null,
    language: config.language,
    accessMode: config.accessMode,
    services: {
      ...config.services,
      customerContract: config.services.customerContract ?? null,
    },
    tenantConfigured: tenantConfigured(config),
    financialsConfigured: financialsConfigured(config),
  };
}

function parseAccessMode(value: string | undefined): AccessMode {
  const mode = (optionalValue(value) ?? "readonly") as AccessMode;
  if (!ACCESS_MODES.has(mode)) {
    throw new ConfigError(
      `BYD_ACCESS_MODE must be "readonly" or "readwrite". Received "${value}".`,
    );
  }
  return mode;
}

function parsePort(value: string | undefined): number {
  if (!optionalValue(value)) {
    return 3000;
  }
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new ConfigError(`PORT must be an integer between 1 and 65535. Received "${value}".`);
  }
  return port;
}

function optionalHost(value: string | undefined): string | undefined {
  const raw = optionalValue(value);
  if (!raw) {
    return undefined;
  }

  let host = raw.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
  if (host.includes("/") || host.includes("@") || host.includes(" ")) {
    throw new ConfigError(
      "BYD_HOST must be a hostname such as my123456.sapbydesign.com, without a path.",
    );
  }
  if (!/^[A-Za-z0-9.-]+$/.test(host)) {
    throw new ConfigError(`BYD_HOST contains invalid characters: "${raw}".`);
  }
  return host.toLowerCase();
}

function optionalSecret(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function optionalValue(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}
