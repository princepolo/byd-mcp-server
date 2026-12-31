import type { BydConfig } from "../config.js";

export class ContractServiceNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContractServiceNotConfiguredError";
  }
}

export function assertCustomerContractConfigured(config: BydConfig): string {
  if (!config.services.customerContract) {
    throw new ContractServiceNotConfiguredError(
      "Customer contract service is not configured. The public ByD samples do not include customer-contract XML. Model and download that service from a tenant, commit the XML, then set BYD_SERVICE_CUSTOMER_CONTRACT.",
    );
  }
  throw new ContractServiceNotConfiguredError(
    `Customer contract service "${config.services.customerContract}" is named in config, but v1 cannot query contracts until the tenant-downloaded XML is added and the entity sets are confirmed. The public samples do not contain that XML.`,
  );
}
