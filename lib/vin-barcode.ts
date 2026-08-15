/** VIN characters exclude I, O, Q per ISO 3779. */
const VIN_CHAR = "[A-HJ-NPR-Z0-9]"
const VIN_REGEX = new RegExp(`${VIN_CHAR}{17}`, "i")
const STRICT_VIN_REGEX = new RegExp(`^${VIN_CHAR}{17}$`, "i")

export function isValidVin(value: string): boolean {
  return STRICT_VIN_REGEX.test(value.trim().toUpperCase())
}

/**
 * Extract a 17-character VIN from barcode raw text.
 * Handles plain VINs and payloads with prefixes/suffixes/whitespace.
 */
export function extractVinFromBarcodeText(raw: string): string | null {
  if (!raw) return null

  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[\s\-_.:]/g, "")

  if (isValidVin(cleaned)) return cleaned

  const match = cleaned.match(VIN_REGEX)
  if (match && isValidVin(match[0])) return match[0]

  // Some scanners include non-alphanumeric separators; strip and retry.
  const alnumOnly = cleaned.replace(/[^A-Z0-9]/g, "")
  if (isValidVin(alnumOnly)) return alnumOnly

  const looseMatch = alnumOnly.match(VIN_REGEX)
  if (looseMatch && isValidVin(looseMatch[0])) return looseMatch[0]

  return null
}

export function isLiveCameraAvailable(): boolean {
  if (typeof window === "undefined") return false
  if (!window.isSecureContext) return false
  const mediaDevices = navigator.mediaDevices
  return !!(mediaDevices && typeof mediaDevices.getUserMedia === "function")
}

export const VIN_BARCODE_FORMATS = [
  "code_39",
  "code_128",
  "code_93",
  "data_matrix",
  "qr_code",
  "pdf417",
  "itf",
  "codabar",
] as const
