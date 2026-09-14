import type { CV } from "@game-cv/schema";

export interface ParseOptions {
  /** Original file name, recorded in cv.meta.sourceFile. */
  sourceFile?: string;
}

/**
 * Parse a CV into the uniform cv.json format.
 *
 * Suggested approach (see README): extract text from the PDF, then ask Claude to
 * produce a JSON document matching the `CV` type, then validate it.
 */
export async function parseCv(_pdf: Uint8Array, _options: ParseOptions = {}): Promise<CV> {
  throw new Error("parseCv is not implemented yet — this is the Parser role's job");
}
