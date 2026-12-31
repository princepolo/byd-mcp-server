import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "../config.js";

export interface PageRequest {
  top?: number | undefined;
  skip?: number | undefined;
}

export interface BoundedPage {
  top: number;
  skip: number;
}

export function boundPage(request: PageRequest = {}): BoundedPage {
  const top = boundTop(request.top);
  const skip = boundSkip(request.skip);
  return { top, skip };
}

export function boundTop(top: number | undefined): number {
  if (top === undefined) {
    return DEFAULT_PAGE_SIZE;
  }
  if (!Number.isFinite(top) || !Number.isInteger(top) || top < 1) {
    throw new Error(`top must be an integer between 1 and ${MAX_PAGE_SIZE}.`);
  }
  return Math.min(top, MAX_PAGE_SIZE);
}

export function boundSkip(skip: number | undefined): number {
  if (skip === undefined) {
    return 0;
  }
  if (!Number.isFinite(skip) || !Number.isInteger(skip) || skip < 0) {
    throw new Error("skip must be an integer greater than or equal to 0.");
  }
  return skip;
}
