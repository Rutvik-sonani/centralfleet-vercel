"use client"

import { useMemo, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Upload, Download, FileSpreadsheet, X, Loader2 } from "lucide-react"

type FieldKey =
  | "carrierName"
  | "pickupLocation"
  | "dropLocation"
  | "vehicleType"
  | "equipmentType"
  | "basePrice"
  | "fuelSurcharge"
  | "totalRate"
  | "validUntil"

type FieldMapping = Partial<Record<FieldKey, string>>

interface UploadRatesModalProps {
  isOpen: boolean
  onClose: () => void
  onUploaded?: () => void
  /** When set (e.g. upload from carrier page), template has no Carrier Name column and all rows use this carrier. */
  fixedCarrierName?: string
  /** When set with fixedCarrierName, rates are stored with this carrier ID. */
  fixedCarrierId?: string
}

/** Parse CSV line respecting quoted fields (same logic as server). */
function parseCsvLine(line: string): string[] {
  const result: string[] = []
  let current = ""
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim())
      current = ""
    } else {
      current += char
    }
  }
  result.push(current.trim())
  return result
}

function normalizeHeader(h: string): string {
  return (h || "")
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

function autoSuggestMapping(headers: string[], fixedCarrierName?: string): FieldMapping {
  const normalized = new Map<string, string>()
  for (const h of headers) normalized.set(normalizeHeader(h), h)

  const pick = (candidates: string[]) => {
    for (const c of candidates) {
      const found = normalized.get(c)
      if (found) return found
    }
    return undefined
  }

  const m: FieldMapping = {}
  if (!fixedCarrierName) {
    m.carrierName = pick(["carrier name", "carrier", "carriername", "carrier_name", "vendor", "provider"])
  }
  m.pickupLocation = pick(["pickup location", "pickup", "origin", "from", "from location", "pickup city", "origin location"])
  m.dropLocation = pick(["drop location", "drop", "destination", "to", "to location", "dropoff", "delivery", "destination location"])
  m.vehicleType = pick(["vehicle type", "vehicle", "vehicletype", "car type", "auto type"])
  m.equipmentType = pick(["equipment type", "equipment", "equipmenttype", "trailer", "equipment type (open/enclosed)", "open enclosed"])
  m.basePrice = pick(["base price", "base", "base rate", "rate", "baseamount", "base amount"])
  m.fuelSurcharge = pick(["fuel surcharge", "fuel", "fuel %", "fuel percent", "fuel surcharge %", "fuel_surcharge"])
  m.totalRate = pick(["total rate", "total", "all in", "all-in", "total price", "price"])
  m.validUntil = pick(["valid until", "valid to", "expiry", "expiration", "expires", "valid date"])
  return m
}

export function UploadRatesModal({ isOpen, onClose, onUploaded, fixedCarrierName, fixedCarrierId }: UploadRatesModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [rowsCount, setRowsCount] = useState<number>(0)
  const [isUploading, setIsUploading] = useState(false)
  const [csvHeaders, setCsvHeaders] = useState<string[]>([])
  const [mapping, setMapping] = useState<FieldMapping>({})
  const [autoMapping, setAutoMapping] = useState<FieldMapping>({})
  const [mappingError, setMappingError] = useState<string | null>(null)
  const [showOptionalMapping, setShowOptionalMapping] = useState(false)
  const [step, setStep] = useState<1 | 2>(1)
  const [fileInputKey, setFileInputKey] = useState(0)
  const [isDragOver, setIsDragOver] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)

  const handleDownloadTemplate = () => {
    if (fixedCarrierName) {
      // No carrier column — Pickup, Drop, Vehicle, Equipment, Base, Fuel, Total, Valid Until
      const header = "Pickup Location,Drop Location,Vehicle Type,Equipment Type,Base Price,Fuel Surcharge,Total Rate,Valid Until\n"
      const example1 = "\"Edmundston, NB\",\"Hawkesbury, ON\",SUV,Enclosed,495,26,623.7,2026-04-10\n"
      const example2 = "\"Edmundston, NB\",\"Montreal, QC\",Sedan,Open,420,24,520.8,2026-04-15\n"
      const csvContent = header + example1 + example2
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.setAttribute("download", "rates-template.csv")
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      return
    }
    // With carrier column
    const header =
      "Carrier Name,Pickup Location,Drop Location,Vehicle Type,Equipment Type,Base Price,Fuel Surcharge,Total Rate,Valid Until\n"
    const example1 =
      "Test FastMove Logistics,\"Edmundston, NB\",\"Hawkesbury, ON\",SUV,Enclosed,495,26,623.7,2026-04-10\n"
    const example2 =
      "Test Prime Carrier Ltd,\"Edmundston, NB\",\"Montreal, QC\",Sedan,Open,420,24,520.8,2026-04-15\n"
    const csvContent = header + example1 + example2

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", "rates-template.csv")
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }

  const resetSelectedFile = () => {
    setFile(null)
    setRowsCount(0)
    setCsvHeaders([])
    setMapping({})
    setAutoMapping({})
    setMappingError(null)
    setFileError(null)
    setShowOptionalMapping(false)
    setStep(1)
    setFileInputKey((k) => k + 1)
  }

  const processSelectedFile = (selected: File) => {
    const nameOk = selected.name.toLowerCase().endsWith(".csv")
    const typeOk = !selected.type || selected.type === "text/csv" || selected.type === "application/vnd.ms-excel"
    if (!nameOk && !typeOk) {
      setFileError("Please upload a valid .csv file.")
      return
    }

    setFileError(null)
    setFile(selected)
    setMappingError(null)
    setStep(1)

    // Rough row count (for display only)
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      if (!text) {
        setRowsCount(0)
        setCsvHeaders([])
        setMapping({})
        return
      }
      const lines = text.trim().split(/\r?\n/).filter(Boolean)
      setRowsCount(Math.max(lines.length - 1, 0))
      const headerLine = lines[0] ?? ""
      const headers = parseCsvLine(headerLine).map((h) => h.replace(/^"|"$/g, "").trim()).filter(Boolean)
      setCsvHeaders(headers)
      const suggested = autoSuggestMapping(headers, fixedCarrierName)
      setAutoMapping(suggested)
      setMapping(suggested)
    }
    reader.readAsText(selected)
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0]
    if (!selected) {
      resetSelectedFile()
      return
    }
    processSelectedFile(selected)
  }

  const requiredFields: Array<{ key: FieldKey; label: string; required: boolean }> = [
    { key: "carrierName", label: "Carrier Name", required: !fixedCarrierName },
    { key: "pickupLocation", label: "Pickup Location", required: true },
    { key: "dropLocation", label: "Drop Location", required: true },
    { key: "vehicleType", label: "Vehicle Type", required: true },
    { key: "equipmentType", label: "Equipment Type", required: true },
    { key: "basePrice", label: "Base Price", required: true },
    { key: "fuelSurcharge", label: "Fuel Surcharge", required: true },
    { key: "totalRate", label: "Total Rate", required: true },
    { key: "validUntil", label: "Valid Until", required: false },
  ].filter((f) => f.key !== "carrierName" || !fixedCarrierName)

  const requiredOnlyFields = useMemo(
    () => requiredFields.filter((f) => f.required),
    [requiredFields],
  )
  const optionalFields = useMemo(
    () => requiredFields.filter((f) => !f.required),
    [requiredFields],
  )

  const validateMapping = (): boolean => {
    const missing = requiredFields
      .filter((f) => f.required)
      .filter((f) => !mapping[f.key] || !(mapping[f.key] as string).trim())
      .map((f) => f.label)

    const chosen = requiredFields
      .map((f) => mapping[f.key])
      .filter((v): v is string => Boolean(v && v.trim()))
    const duplicates = chosen.filter((v, i) => chosen.indexOf(v) !== i)

    if (missing.length > 0) {
      setMappingError(`Please map required fields: ${missing.join(", ")}.`)
      return false
    }
    if (duplicates.length > 0) {
      setMappingError("Each CSV column can only be used once. Please remove duplicate mappings.")
      return false
    }
    setMappingError(null)
    return true
  }

  const missingRequiredCount = requiredFields
    .filter((f) => f.required)
    .filter((f) => !mapping[f.key] || !(mapping[f.key] as string).trim()).length

  const requiredCount = requiredFields.filter((f) => f.required).length
  const mappedRequiredCount = requiredCount - missingRequiredCount
  const usedHeaders = new Set(
    requiredFields
      .map((f) => mapping[f.key])
      .filter((v): v is string => Boolean(v && v.trim()))
  )
  const isFieldAutoMapped = (key: FieldKey) =>
    (autoMapping[key] ?? "") === (mapping[key] ?? "") && Boolean(mapping[key])

  const handleUpload = async () => {
    if (!file) return
    try {
      if (!validateMapping()) return
      setIsUploading(true)
      const formData = new FormData()
      formData.append("file", file)
      if (fixedCarrierName) formData.append("carrier_name", fixedCarrierName)
      if (fixedCarrierId) formData.append("carrier_id", fixedCarrierId)
      formData.append("mapping", JSON.stringify(mapping))

      const response = await fetch("/api/admin/rates/upload", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        console.error("Upload failed", await response.text())
        return
      }

      if (onUploaded) onUploaded()
      setFile(null)
      setRowsCount(0)
      setCsvHeaders([])
      setMapping({})
      setMappingError(null)
      setShowOptionalMapping(false)
      setStep(1)
      onClose()
    } catch (err) {
      console.error("Error uploading rates CSV:", err)
    } finally {
      setIsUploading(false)
    }
  }

  const handleClose = () => {
    setStep(1)
    setShowOptionalMapping(false)
    setMappingError(null)
    resetSelectedFile()
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload Carrier Rates</DialogTitle>
          <DialogDescription>
            {fixedCarrierName
              ? `Import rates for this carrier in bulk. Template has no carrier column — all rows will use ${fixedCarrierName}.`
              : "Import carrier pricing in bulk using a CSV file."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Download template */}
          <div className="flex items-center justify-between rounded-md border border-dashed border-gray-200 bg-gray-50 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-gray-900">Download Example CSV</p>
              <p className="text-xs text-gray-500">
                {fixedCarrierName ? "Template has no carrier column (carrier is already selected)." : "Use this template to format your file correctly before uploading."}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
              <Download className="h-4 w-4 mr-2" />
              Download Template
            </Button>
          </div>

          {/* Step 1: Choose file */}
          {step === 1 && (
            <div
              className={`rounded-lg border border-dashed px-4 py-6 text-center transition-colors ${
                isDragOver ? "border-blue-400 bg-blue-50" : "border-gray-300 bg-white"
              }`}
              onDragEnter={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setIsDragOver(true)
              }}
              onDragOver={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setIsDragOver(true)
              }}
              onDragLeave={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setIsDragOver(false)
              }}
              onDrop={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setIsDragOver(false)
                const dropped = e.dataTransfer.files?.[0]
                if (dropped) processSelectedFile(dropped)
              }}
            >
              <div className="flex justify-center mb-3">
                <div className="rounded-full bg-blue-50 p-3">
                  <FileSpreadsheet className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-900">Step 1: Choose CSV file</p>
              <p className="text-xs text-gray-500 mb-4">
                Drag & drop a .csv file here, or browse to select one.
              </p>

              <div className="flex justify-center">
                <label className="inline-flex items-center rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 shadow-sm hover:bg-gray-50 cursor-pointer">
                  <Upload className="h-4 w-4 mr-2" />
                  Browse Files
                  <input key={fileInputKey} type="file" accept=".csv" className="hidden" onChange={handleFileChange} />
                </label>
              </div>

              <p className="mt-3 text-xs text-gray-400">Accepted format: .csv</p>
              {fileError && (
                <div className="mt-3 text-xs text-red-600">
                  {fileError}
                </div>
              )}

              {file && (
                <div className="mt-4 flex items-center justify-center space-x-2 text-xs text-gray-700">
                  <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1">
                    {file.name}
                    <button
                      type="button"
                      className="ml-1 text-gray-400 hover:text-gray-600"
                      onClick={() => {
                        resetSelectedFile()
                      }}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                  {rowsCount > 0 && <span>· {rowsCount} row{rowsCount !== 1 ? "s" : ""} detected</span>}
                </div>
              )}
            </div>
          )}

          {/* Field mapping */}
          {step === 2 && file && csvHeaders.length > 0 && (
            <div className="rounded-md border border-gray-200 bg-white p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-gray-900">Map columns</p>
                  <p className="text-xs text-gray-500">
                    Required fields must be mapped to enable import.
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${missingRequiredCount === 0 ? "bg-green-50 text-green-700 border border-green-200" : "bg-amber-50 text-amber-700 border border-amber-200"}`}>
                    {mappedRequiredCount}/{requiredCount} required mapped
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2"
                      onClick={() => {
                        const suggested = autoSuggestMapping(csvHeaders, fixedCarrierName)
                        setAutoMapping(suggested)
                        setMapping(suggested)
                        setMappingError(null)
                      }}
                    >
                      Auto-map
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-gray-600"
                      onClick={() => {
                        setMapping({})
                        setMappingError(null)
                      }}
                    >
                      Clear
                    </Button>
                  </div>
                </div>
              </div>

              {mappingError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {mappingError}
                </div>
              )}

              {/* Required mappings (compact grid) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {requiredOnlyFields.map((f) => {
                  const current = (mapping[f.key] ?? "") as string
                  return (
                    <div key={f.key} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-medium text-gray-800">
                          {f.label} <span className="text-red-500">*</span>
                        </label>
                        {isFieldAutoMapped(f.key) && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                            Auto
                          </span>
                        )}
                      </div>
                      <select
                        className={`w-full h-9 rounded-md border bg-white px-2 text-sm ${!current ? "border-amber-300" : "border-gray-300"}`}
                        value={current}
                        onChange={(e) => {
                          const val = e.target.value || undefined
                          setMapping((prev) => ({ ...prev, [f.key]: val }))
                          setMappingError(null)
                        }}
                      >
                        <option value="">Select column…</option>
                        {csvHeaders.map((h) => {
                          const disabled = usedHeaders.has(h) && h !== current
                          return (
                            <option key={`${f.key}-${h}`} value={h} disabled={disabled}>
                              {h}{disabled ? " (used)" : ""}
                            </option>
                          )
                        })}
                      </select>
                    </div>
                  )
                })}
              </div>

              {/* Optional mappings (collapsed by default) */}
              {optionalFields.length > 0 && (
                <div className="pt-1">
                  <button
                    type="button"
                    className="text-xs font-medium text-gray-700 hover:text-gray-900 underline underline-offset-2"
                    onClick={() => setShowOptionalMapping((s) => !s)}
                  >
                    {showOptionalMapping ? "Hide optional fields" : "Show optional fields"}
                  </button>

                  {showOptionalMapping && (
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {optionalFields.map((f) => {
                        const current = (mapping[f.key] ?? "") as string
                        return (
                          <div key={f.key} className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <label className="text-xs font-medium text-gray-800">{f.label}</label>
                              {isFieldAutoMapped(f.key) && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                                  Auto
                                </span>
                              )}
                            </div>
                            <select
                              className="w-full h-9 rounded-md border border-gray-300 bg-white px-2 text-sm"
                              value={current}
                              onChange={(e) => {
                                const val = e.target.value || undefined
                                setMapping((prev) => ({ ...prev, [f.key]: val }))
                                setMappingError(null)
                              }}
                            >
                              <option value="">Not used</option>
                              {csvHeaders.map((h) => {
                                const disabled = usedHeaders.has(h) && h !== current
                                return (
                                  <option key={`${f.key}-${h}`} value={h} disabled={disabled}>
                                    {h}{disabled ? " (used)" : ""}
                                  </option>
                                )
                              })}
                            </select>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Footer buttons */}
          <div className="flex justify-between items-center">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>

            {step === 1 ? (
              <Button
                className="bg-blue-600 hover:bg-blue-700 text-white"
                disabled={!file || csvHeaders.length === 0}
                onClick={() => setStep(2)}
              >
                Next
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  disabled={isUploading}
                  onClick={() => {
                    setMappingError(null)
                    setStep(1)
                  }}
                >
                  Back
                </Button>
                <Button
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                  disabled={!file || isUploading || missingRequiredCount > 0}
                  onClick={handleUpload}
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    `Import ${rowsCount || 0} Rates`
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

