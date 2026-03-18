"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Upload, Download, FileSpreadsheet, X, Loader2 } from "lucide-react"

interface UploadRatesModalProps {
  isOpen: boolean
  onClose: () => void
  onUploaded?: () => void
  /** When set (e.g. upload from carrier page), template has no Carrier Name column and all rows use this carrier. */
  fixedCarrierName?: string
  /** When set with fixedCarrierName, rates are stored with this carrier ID. */
  fixedCarrierId?: string
}

export function UploadRatesModal({ isOpen, onClose, onUploaded, fixedCarrierName, fixedCarrierId }: UploadRatesModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [rowsCount, setRowsCount] = useState<number>(0)
  const [isUploading, setIsUploading] = useState(false)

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

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0]
    if (!selected) {
      setFile(null)
      setRowsCount(0)
      return
    }
    setFile(selected)

    // Rough row count (for display only)
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      if (!text) {
        setRowsCount(0)
        return
      }
      const lines = text.trim().split(/\r?\n/).filter(Boolean)
      // subtract header if present
      setRowsCount(Math.max(lines.length - 1, 0))
    }
    reader.readAsText(selected)
  }

  const handleUpload = async () => {
    if (!file) return
    try {
      setIsUploading(true)
      const formData = new FormData()
      formData.append("file", file)
      if (fixedCarrierName) formData.append("carrier_name", fixedCarrierName)
      if (fixedCarrierId) formData.append("carrier_id", fixedCarrierId)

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
      onClose()
    } catch (err) {
      console.error("Error uploading rates CSV:", err)
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload Carrier Rates</DialogTitle>
          <DialogDescription>
            {fixedCarrierName
              ? `Import rates for this carrier in bulk. Template has no carrier column — all rows will use ${fixedCarrierName}.`
              : "Import carrier pricing in bulk using a CSV file."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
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

          {/* Upload area */}
          <div className="rounded-lg border border-dashed border-gray-300 bg-white px-4 py-8 text-center">
            <div className="flex justify-center mb-3">
              <div className="rounded-full bg-blue-50 p-3">
                <FileSpreadsheet className="h-6 w-6 text-blue-600" />
              </div>
            </div>
            <p className="text-sm font-medium text-gray-900">Drag and drop your CSV file here</p>
            <p className="text-xs text-gray-500 mb-4">or browse files from your computer</p>

            <div className="flex justify-center">
              <label className="inline-flex items-center rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 shadow-sm hover:bg-gray-50 cursor-pointer">
                <Upload className="h-4 w-4 mr-2" />
                Browse Files
                <input type="file" accept=".csv" className="hidden" onChange={handleFileChange} />
              </label>
            </div>

            <p className="mt-3 text-xs text-gray-400">Accepted format: .csv</p>

            {file && (
              <div className="mt-4 flex items-center justify-center space-x-2 text-xs text-gray-700">
                <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1">
                  {file.name}
                  <button
                    type="button"
                    className="ml-1 text-gray-400 hover:text-gray-600"
                    onClick={() => {
                      setFile(null)
                      setRowsCount(0)
                    }}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
                {rowsCount > 0 && <span>· {rowsCount} row{rowsCount !== 1 ? "s" : ""} detected</span>}
              </div>
            )}
          </div>

          {/* Footer buttons */}
          <div className="flex justify-between items-center">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700 text-white"
              disabled={!file || isUploading}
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
        </div>
      </DialogContent>
    </Dialog>
  )
}

