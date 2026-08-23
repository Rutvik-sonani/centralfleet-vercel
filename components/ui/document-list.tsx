"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  FileText, 
  Image, 
  File, 
  Download, 
  Eye, 
  User
} from "lucide-react"
import { formatFileSize } from "@/lib/utils"
import { formatDate } from "@/lib/utils/date-time"

interface Document {
  id: string
  name: string
  type: string
  url: string
  uploadedAt: string
  fileSize: number
  mimeType: string
  uploader?: {
    id: string
    firstName: string
    lastName: string
    email: string
  }
}

interface DocumentListProps {
  documents: Document[]
  onRefresh: () => void
  showUploadButton?: boolean
  onUploadClick?: () => void
  title?: string
}

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  'INSURANCE': 'Insurance Certificate',
  'REGISTRATION': 'Registration Document',
  'LICENSE': 'License Document',
  'CERTIFICATE': 'Certificate',
  'CONTRACT': 'Contract',
  'INVOICE': 'Invoice',
  'BILL_OF_LADING': 'Bill of Lading',
  'DELIVERY_RECEIPT': 'Delivery Receipt',
  'PHOTO': 'Photo',
  'DAMAGE_REPORT': 'Damage Report',
  'INSPECTION': 'Inspection Report',
  'RELEASE_FORM': 'Release form',
  'release_form': 'Release form',
  'OTHER': 'Other'
}



export default function DocumentList({
  documents,
  onRefresh,
  showUploadButton = false,
  onUploadClick,
  title = "Documents & Files"
}: DocumentListProps) {
  const [loading, setLoading] = useState(false)

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) {
      return <Image className="h-5 w-5 text-green-600" />
    } else if (mimeType === 'application/pdf') {
      return <FileText className="h-5 w-5 text-red-600" />
    } else {
      return <File className="h-5 w-5 text-blue-600" />
    }
  }

  const handleDownload = async (document: Document) => {
    try {
      setLoading(true)
      const response = await fetch(document.url)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = document.name
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error('Download error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleView = (document: Document) => {
    window.open(document.url, '_blank')
  }



  if (documents.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500 mb-2">No documents uploaded</p>
            <p className="text-sm text-gray-400">
              Upload contracts, photos, or other files related to this {title.toLowerCase().includes('quote') ? 'quote' : 'order'}
            </p>
            {showUploadButton && onUploadClick && (
              <Button variant="outline" className="mt-4 bg-transparent" onClick={onUploadClick}>
                <FileText className="h-4 w-4 mr-2" />
                Upload Document
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">{title}</CardTitle>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onRefresh}>
            Refresh
          </Button>
          {showUploadButton && onUploadClick && (
            <Button variant="outline" size="sm" onClick={onUploadClick}>
              <FileText className="h-4 w-4 mr-2" />
              Upload Document
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {documents.map((document) => (
            <div
              key={document.id}
              className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center space-x-3 flex-1 min-w-0">
                {getFileIcon(document.mimeType)}
                                 <div className="flex-1 min-w-0">
                   <div className="flex items-center gap-2 mb-1">
                     <p className="text-sm font-medium text-gray-900 truncate">
                       {document.name}
                     </p>
                   </div>
                   <div className="flex items-center gap-4 text-xs text-gray-500">
                     <span>{DOCUMENT_TYPE_LABELS[document.type] || document.type}</span>
                     <span>{formatFileSize(document.fileSize)}</span>
                     <span>Uploaded {formatDate(document.uploadedAt)}</span>
                     {document.uploader && (
                       <span className="flex items-center gap-1">
                         <User className="h-3 w-3" />
                         {document.uploader.firstName} {document.uploader.lastName}
                       </span>
                     )}
                   </div>
                 </div>
              </div>
              <div className="flex gap-1 ml-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleView(document)}
                  className="h-8 w-8 p-0"
                  title="View document"
                >
                  <Eye className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDownload(document)}
                  disabled={loading}
                  className="h-8 w-8 p-0"
                  title="Download document"
                >
                  <Download className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
