"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import {
  FileText,
  Download,
  Image,
  File,
  Paperclip,
  Calendar,
  User,
  ExternalLink,
  Upload,
  X
} from "lucide-react"
import { formatDate } from "@/lib/utils/date-time"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/auth-context"

interface QuoteDocument {
  id: string
  name: string
  type: string
  url: string
  uploadedAt: string
  fileSize: number
  mimeType: string
  uploader: {
    id: string
    first_name: string
    last_name: string
    email: string
    role: string
  }
}

interface QuoteDocumentsProps {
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

// Utility function to get uploader display text
const getUploaderDisplayText = (uploader: { id: string; first_name: string; last_name: string; email: string; role: string }, currentUser: any) => {
  // Handle missing uploader data
  if (!uploader) return 'Unknown'
  
  // Handle missing user data
  if (!currentUser) {
    const firstName = uploader.first_name || 'Unknown'
    const lastName = uploader.last_name || ''
    return `${firstName} ${lastName}`.trim()
  }
  
  // Check if the uploader is the current user
  if (uploader.id === currentUser.id) {
    return 'Uploaded by You'
  }
  
  // Check if the uploader is an admin based on role
  if (uploader.role === 'ADMIN') {
    return 'Uploaded by Admin'
  }
  
  // Fallback: Check if the uploader is an admin based on email pattern
  // Admin emails typically contain 'admin' or 'centralfleet'
  if (uploader.email && (uploader.email.includes('admin') || uploader.email.includes('centralfleet'))) {
    return 'Uploaded by Admin'
  }
  
  // Default to showing the name (handle undefined values)
  const firstName = uploader.first_name || 'Unknown'
  const lastName = uploader.last_name || ''
  return `Uploaded by ${firstName} ${lastName}`.trim()
}

// Document type options
const documentTypes = [
  { value: 'INSURANCE', label: 'Insurance' },
  { value: 'REGISTRATION', label: 'Registration' },
  { value: 'LICENSE', label: 'License' },
  { value: 'CERTIFICATE', label: 'Certificate' },
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'INVOICE', label: 'Invoice' },
  { value: 'BILL_OF_LADING', label: 'Bill of Lading' },
  { value: 'DELIVERY_RECEIPT', label: 'Delivery Receipt' },
  { value: 'PHOTO', label: 'Photo' },
  { value: 'DAMAGE_REPORT', label: 'Damage Report' },
  { value: 'INSPECTION', label: 'Inspection' },
  { value: 'RELEASE_FORM', label: 'Release form' },
  { value: 'OTHER', label: 'Other' }
]

export default function QuoteDocuments({ quoteId, showUploadButton = false, onUpload }: QuoteDocumentsProps) {
  const { user } = useAuth()
  const [documents, setDocuments] = useState<QuoteDocument[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showUploadDialog, setShowUploadDialog] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [documentName, setDocumentName] = useState("")
  const [documentType, setDocumentType] = useState("")
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>("")
  const [vehicles, setVehicles] = useState<any[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    fetchDocuments()
    fetchVehicles()
  }, [quoteId])

  const fetchDocuments = async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const response = await fetch(`/api/quotes/${quoteId}/documents`)
      const data = await response.json()
      
      if (data.success) {
        setDocuments(data.documents || [])
      } else {
        setError(data.error || 'Failed to load documents')
      }
    } catch (error) {
      console.error('Error fetching documents:', error)
      setError('Failed to load documents')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchVehicles = async () => {
    try {
      const response = await fetch(`/api/quotes/${quoteId}`)
      const data = await response.json()
      
      if (data.success && data.quote.vehicles) {
        setVehicles(data.quote.vehicles)
      }
    } catch (error) {
      console.error('Error fetching vehicles:', error)
    }
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Validate file type
      const allowedTypes = [
        'application/pdf',
        'image/jpeg',
        'image/png',
        'image/jpg',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ]

      if (!allowedTypes.includes(file.type)) {
        toast({
          variant: "destructive",
          title: "Invalid file type",
          description: "Please select a PDF, JPG, PNG, DOC, or DOCX file."
        })
        return
      }

      // Validate file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          variant: "destructive",
          title: "File too large",
          description: "Please select a file smaller than 10MB."
        })
        return
      }

      setSelectedFile(file)
      // Auto-populate document name with smart truncation for very long names
      const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "") // Remove extension
      const truncatedName = nameWithoutExt.length > 50 
        ? nameWithoutExt.substring(0, 50) + "..." 
        : nameWithoutExt
      setDocumentName(truncatedName)
    }
  }

  const handleUpload = async () => {
    if (!selectedFile || !documentName || !documentType) {
      toast({
        variant: "destructive",
        title: "Missing information",
        description: "Please select a file, enter a name, and choose a document type."
      })
      return
    }

    // Vehicle selection is now optional

    setIsUploading(true)

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('name', documentName)
      formData.append('type', documentType)
      
      // Only add vehicle_id if a vehicle is selected
      if (selectedVehicleId) {
        formData.append('vehicle_id', selectedVehicleId)
      }

      const response = await fetch(`/api/quotes/${quoteId}/documents`, {
        method: 'POST',
        body: formData
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: "Document uploaded successfully",
          description: `${documentName} has been uploaded.`
        })
        
        // Reset form
        setSelectedFile(null)
        setDocumentName("")
        setDocumentType("")
        setSelectedVehicleId("")
        setShowUploadDialog(false)
        
        // Refresh documents
        fetchDocuments()
        onUpload?.()
      } else {
        throw new Error(data.error || 'Upload failed')
      }
    } catch (error) {
      console.error('Upload error:', error)
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload document. Please try again."
      })
    } finally {
      setIsUploading(false)
    }
  }

  const handleDownload = (doc: QuoteDocument) => {
    try {
      // Create a temporary link to trigger download
      const link = document.createElement('a')
      link.href = doc.url
      link.download = doc.name
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      
      // Add the link to the DOM temporarily
      document.body.appendChild(link)
      
      // Trigger the download
      link.click()
      
      // Clean up
      document.body.removeChild(link)
      
      // Show success message
      toast({
        title: "Download started",
        description: `${doc.name} is being downloaded.`
      })
    } catch (error) {
      console.error('Download error:', error)
      toast({
        variant: "destructive",
        title: "Download failed",
        description: "Failed to download the file. Please try again."
      })
    }
  }

  const handleViewFile = (doc: QuoteDocument) => {
    try {
      // Check if the file can be viewed in browser
      const viewableTypes = [
        'application/pdf',
        'image/jpeg',
        'image/jpg', 
        'image/png',
        'image/gif',
        'image/webp',
        'text/plain',
        'text/html'
      ]
      
      if (viewableTypes.includes(doc.mimeType)) {
        // Method 1: Try using window.open with user gesture
        try {
          const newWindow = window.open(doc.url, '_blank', 'noopener,noreferrer')
          if (newWindow) {
            toast({
              title: "Opening file",
              description: `${doc.name} is opening in a new tab.`
            })
            return
          }
        } catch (popupError) {
          console.log('Popup blocked, trying alternative method')
        }
        
        // Method 2: Create a temporary link and click it (more reliable)
        const link = document.createElement('a')
        link.href = doc.url
        link.target = '_blank'
        link.rel = 'noopener,noreferrer'
        link.style.display = 'none'
        
        // Add the link to the DOM temporarily
        document.body.appendChild(link)
        
        // Trigger the click
        link.click()
        
        // Clean up after a short delay
        setTimeout(() => {
          if (document.body.contains(link)) {
            document.body.removeChild(link)
          }
        }, 100)
        
        toast({
          title: "Opening file",
          description: `${doc.name} is opening in a new tab.`
        })
      } else {
        // For non-viewable file types, trigger download
        toast({
          title: "File not viewable",
          description: `${doc.name} will be downloaded instead.`
        })
        handleDownload(doc)
      }
    } catch (error) {
      console.error('View file error:', error)
      toast({
        variant: "destructive",
        title: "Failed to open file",
        description: "Unable to open the file. Please try downloading it instead."
      })
    }
  }

  const handleCloseDialog = () => {
    setShowUploadDialog(false)
    setSelectedFile(null)
    setDocumentName("")
    setDocumentType("")
    setSelectedVehicleId("")
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Paperclip className="h-5 w-5 mr-2" />
            Quote Documents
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
          <CardTitle className="flex items-center">
            <Paperclip className="h-5 w-5 mr-2" />
            Quote Documents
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
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center text-lg">
              <Paperclip className="h-5 w-5 mr-2" />
              Quote Documents ({documents.length})
            </CardTitle>
            {showUploadButton && (
              <Button variant="outline" size="sm" onClick={() => setShowUploadDialog(true)}>
                <Upload className="h-4 w-4 mr-2" />
                Add Document
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <h3 className="text-lg font-medium text-gray-900 mb-1">No documents uploaded</h3>
              <p className="text-sm text-gray-500">
                {showUploadButton 
                  ? "Upload contracts, photos, or other files related to this quote"
                  : "No documents have been uploaded for this quote yet"
                }
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {documents.map((document, index) => (
                <div key={document.id}>
                  {index > 0 && <Separator />}
                  <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <div className="flex-shrink-0 text-gray-500">
                        {getFileIcon(document.mimeType)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <h4 className="text-sm font-medium text-gray-900 truncate">
                            {document.name}
                          </h4>
                          <Badge variant="secondary" className="text-xs">
                            {document.type.replace('_', ' ')}
                          </Badge>
                          <Badge 
                            variant="secondary" 
                            className={`text-xs ${getFileTypeBadgeColor(document.mimeType)}`}
                          >
                            {document.mimeType.split('/').pop()?.toUpperCase()}
                          </Badge>
                        </div>
                        <div className="flex items-center space-x-4 text-xs text-gray-500">
                          <span className="flex items-center">
                            <File className="h-3 w-3 mr-1" />
                            {formatFileSize(document.fileSize)}
                          </span>
                          <span className="flex items-center">
                            <Calendar className="h-3 w-3 mr-1" />
                            {formatDate(document.uploadedAt)}
                          </span>
                          <span className="flex items-center">
                            <User className="h-3 w-3 mr-1" />
                            {getUploaderDisplayText(document.uploader, user)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1 ml-3">
                      {document.mimeType.startsWith('image/') || document.mimeType === 'application/pdf' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewFile(document)}
                          className="h-8 w-8 p-0"
                          title="View file"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      ) : null}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDownload(document)}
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
      </Card>

      {/* Upload Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="sm:max-w-2xl max-w-[95vw]">
          <DialogHeader>
            <DialogTitle>Upload Document</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* File Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select File
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 hover:border-gray-400 transition-colors">
                {!selectedFile ? (
                  <div className="text-center">
                    <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500 mb-2">
                      Upload PDF, JPG, PNG, DOC, or DOCX files up to 10MB
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => document.getElementById('file-input')?.click()}
                    >
                      Choose File
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                    <div className="flex-shrink-0 mt-1">
                      {getFileIcon(selectedFile.type)}
                    </div>
                    <div className="flex-1 min-w-0 overflow-hidden">
                      <p className="text-sm font-medium text-gray-900">
                        {selectedFile.name.length > 50 
                          ? `${selectedFile.name.substring(0, 50)}...` 
                          : selectedFile.name
                        }
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {formatFileSize(selectedFile.size)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedFile(null)}
                      className="h-6 w-6 p-0 flex-shrink-0 text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
              <input
                id="file-input"
                type="file"
                onChange={handleFileSelect}
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                className="hidden"
              />
            </div>

            {/* Document Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Document Name
              </label>
              <input
                type="text"
                value={documentName}
                onChange={(e) => setDocumentName(e.target.value)}
                placeholder="Enter document name..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Document Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Document Type
              </label>
              <Select value={documentType} onValueChange={setDocumentType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select document type" />
                </SelectTrigger>
                <SelectContent>
                  {documentTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Vehicle Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Vehicle
              </label>
              <Select value={selectedVehicleId} onValueChange={setSelectedVehicleId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select vehicle for this document" />
                </SelectTrigger>
                <SelectContent>
                  {vehicles.map((vehicle) => (
                    <SelectItem key={vehicle.id} value={vehicle.id.toString()}>
                      {vehicle.year} {vehicle.make} {vehicle.model}{vehicle.type ? ` ${vehicle.type}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={handleCloseDialog}
              disabled={isUploading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpload}
              disabled={!selectedFile || !documentName || !documentType || isUploading}
            >
              {isUploading ? "Uploading..." : "Upload Document"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
