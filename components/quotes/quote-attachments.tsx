"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import AttachmentUploadDialog from "./attachment-upload-dialog"
import {
  FileText,
  Download,
  Image,
  File,
  Paperclip,
  Calendar,
  User,
  ExternalLink
} from "lucide-react"
import { formatDate } from "@/lib/utils/date-time"

interface QuoteAttachment {
  id: number
  quote_id: number
  file_name: string
  file_path: string
  file_size: number
  file_type: string
  uploaded_by: number
  created_at: string
}

interface QuoteAttachmentsProps {
  quoteId: string
  showUploadButton?: boolean
  onUpload?: () => void
}

// Utility function to format file size
const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// Utility function to get file icon
const getFileIcon = (fileType: string) => {
  if (fileType.startsWith('image/')) {
    return <Image className="h-5 w-5" />
  } else if (fileType === 'application/pdf') {
    return <FileText className="h-5 w-5" />
  } else {
    return <File className="h-5 w-5" />
  }
}

// Utility function to get file type badge color
const getFileTypeBadgeColor = (fileType: string): string => {
  if (fileType.startsWith('image/')) {
    return 'bg-green-100 text-green-800'
  } else if (fileType === 'application/pdf') {
    return 'bg-red-100 text-red-800'
  } else if (fileType.includes('word')) {
    return 'bg-blue-100 text-blue-800'
  } else {
    return 'bg-gray-100 text-gray-800'
  }
}

export default function QuoteAttachments({ quoteId, showUploadButton = false, onUpload }: QuoteAttachmentsProps) {
  const [attachments, setAttachments] = useState<QuoteAttachment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showUploadDialog, setShowUploadDialog] = useState(false)

  useEffect(() => {
    const fetchAttachments = async () => {
      setIsLoading(true)
      setError(null)
      
      try {
        const response = await fetch(`/api/quotes/${quoteId}/attachments`)
        const data = await response.json()
        
        if (data.success) {
          setAttachments(data.attachments || [])
        } else {
          setError(data.error || 'Failed to load attachments')
        }
      } catch (error) {
        console.error('Error fetching attachments:', error)
        setError('Failed to load attachments')
      } finally {
        setIsLoading(false)
      }
    }

    if (quoteId) {
      fetchAttachments()
    }
  }, [quoteId])

  const handleRefreshAttachments = () => {
    const fetchAttachments = async () => {
      setIsLoading(true)
      setError(null)
      
      try {
        const response = await fetch(`/api/quotes/${quoteId}/attachments`)
        const data = await response.json()
        
        if (data.success) {
          setAttachments(data.attachments || [])
        } else {
          setError(data.error || 'Failed to load attachments')
        }
      } catch (error) {
        console.error('Error fetching attachments:', error)
        setError('Failed to load attachments')
      } finally {
        setIsLoading(false)
      }
    }

    fetchAttachments()
  }

  const handleDownload = (attachment: QuoteAttachment) => {
    // Create a temporary link to trigger download
    const link = document.createElement('a')
    link.href = attachment.file_path
    link.download = attachment.file_name
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleViewFile = (attachment: QuoteAttachment) => {
    // Open file in new tab
    window.open(attachment.file_path, '_blank')
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center text-lg">
            <Paperclip className="h-5 w-5 mr-2" />
            Quote Attachments
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="h-16 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center text-lg">
            <Paperclip className="h-5 w-5 mr-2" />
            Quote Attachments
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <p className="text-sm text-red-600">{error}</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center text-lg">
            <Paperclip className="h-4 w-4 mr-2 text-lg" />
            Quote Attachments ({attachments.length})
          </CardTitle>
          {showUploadButton && (
            <Button variant="outline" size="default" onClick={() => setShowUploadDialog(true)}>
              <Paperclip className="h-4 w-4 mr-2 text-sm" />
              Add Attachment
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {attachments.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <h3 className="text-lg font-medium text-gray-900 mb-1">No attachments</h3>
            <p className="text-sm text-gray-500">
              {showUploadButton 
                ? "Upload documents related to this quote"
                : "No documents have been attached to this quote yet"
              }
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {attachments.map((attachment, index) => (
              <div key={attachment.id}>
                {index > 0 && <Separator />}
                <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <div className="flex-shrink-0 text-gray-500">
                      {getFileIcon(attachment.file_type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <h4 className="text-sm font-medium text-gray-900 truncate">
                          {attachment.file_name}
                        </h4>
                        <Badge 
                          variant="secondary" 
                          className={`text-xs ${getFileTypeBadgeColor(attachment.file_type)}`}
                        >
                          {attachment.file_type.split('/').pop()?.toUpperCase()}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        <span className="flex items-center">
                          <File className="h-3 w-3 mr-1" />
                          {formatFileSize(attachment.file_size)}
                        </span>
                        <span className="flex items-center">
                          <Calendar className="h-3 w-3 mr-1" />
                          {formatDate(attachment.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1 ml-3">
                    {attachment.file_type.startsWith('image/') || attachment.file_type === 'application/pdf' ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewFile(attachment)}
                        className="h-8 w-8 p-0"
                        title="View file"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDownload(attachment)}
                      className="h-8 w-8 p-0"
                      title="Download file"
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
      
      {/* Upload Dialog */}
      <AttachmentUploadDialog
        isOpen={showUploadDialog}
        onClose={() => setShowUploadDialog(false)}
        onUploadComplete={handleRefreshAttachments}
        quoteId={quoteId}
      />
    </Card>
  )
}