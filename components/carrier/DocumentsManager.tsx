"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  FileText,
  Upload,
  Download,
  Edit,
  Trash2,
  AlertCircle,
  CheckCircle,
  Clock,
  Eye,
  Plus,
  X
} from "lucide-react"

interface CarrierDocument {
  id: string
  carrierId: string
  name: string
  type: 'insurance' | 'registration' | 'license' | 'certificate' | 'other'
  url: string
  uploadedAt: string
  expiryDate?: string
  status: 'valid' | 'expired' | 'pending'
  verifiedBy?: string
  verifiedAt?: string
  fileSize: number
  mimeType: string
  description?: string
}

interface DocumentsManagerProps {
  carrierId: string
}

export default function DocumentsManager({ carrierId }: DocumentsManagerProps) {
  const [documents, setDocuments] = useState<CarrierDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [selectedDocument, setSelectedDocument] = useState<CarrierDocument | null>(null)

  // Form states
  const [uploadForm, setUploadForm] = useState({
    file: null as File | null,
    name: '',
    type: 'other' as CarrierDocument['type'],
    expiryDate: '',
    description: ''
  })

  const [editForm, setEditForm] = useState({
    name: '',
    type: 'other' as CarrierDocument['type'],
    expiryDate: '',
    description: '',
    status: 'pending' as CarrierDocument['status']
  })

  useEffect(() => {
    loadDocuments()
  }, [carrierId])

  const loadDocuments = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/admin/carriers/${carrierId}/documents`)
      const data = await response.json()

      if (data.success) {
        setDocuments(data.documents)
      } else {
        console.error('Failed to load documents:', data.error)
      }
    } catch (error) {
      console.error('Error loading documents:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadForm.file || !uploadForm.name || !uploadForm.type) return

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', uploadForm.file)
      formData.append('name', uploadForm.name)
      formData.append('type', uploadForm.type)
      formData.append('expiryDate', uploadForm.expiryDate)
      formData.append('description', uploadForm.description)

      const response = await fetch(`/api/admin/carriers/${carrierId}/documents`, {
        method: 'POST',
        body: formData
      })

      const data = await response.json()

      if (data.success) {
        setDocuments([...documents, data.document])
        setUploadModalOpen(false)
        resetUploadForm()
        alert('Document uploaded successfully!')
      } else {
        alert('Failed to upload document: ' + data.error)
      }
    } catch (error) {
      console.error('Error uploading document:', error)
      alert('Failed to upload document')
    } finally {
      setUploading(false)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDocument) return

    setUpdating(true)
    try {
      const response = await fetch(`/api/admin/carriers/${carrierId}/documents/${selectedDocument.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: editForm.name,
          type: editForm.type,
          description: editForm.description
        })
      })

      const data = await response.json()

      if (data.success) {
        setDocuments(documents.map(doc => 
          doc.id === selectedDocument.id ? data.document : doc
        ))
        setEditModalOpen(false)
        setSelectedDocument(null)
      } else {
        alert('Failed to update document: ' + data.error)
      }
    } catch (error) {
      console.error('Error updating document:', error)
      alert('Failed to update document')
    } finally {
      setUpdating(false)
    }
  }

  const handleDelete = async (documentId: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return

    try {
      const response = await fetch(`/api/admin/carriers/${carrierId}/documents/${documentId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        setDocuments(documents.filter(doc => doc.id !== documentId))
        alert('Document deleted successfully!')
      } else {
        alert('Failed to delete document: ' + data.error)
      }
    } catch (error) {
      console.error('Error deleting document:', error)
      alert('Failed to delete document')
    }
  }

  const openEditModal = (document: CarrierDocument) => {
    setSelectedDocument(document)
    setEditForm({
      name: document.name,
      type: document.type,
      expiryDate: document.expiryDate || '',
      description: document.description || '',
      status: document.status
    })
    setEditModalOpen(true)
  }

  const resetUploadForm = () => {
    setUploadForm({
      file: null,
      name: '',
      type: 'other',
      expiryDate: '',
      description: ''
    })
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'valid':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'expired':
        return <AlertCircle className="h-4 w-4 text-red-600" />
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-600" />
      default:
        return <Clock className="h-4 w-4 text-gray-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'valid':
        return 'bg-green-100 text-green-800'
      case 'expired':
        return 'bg-red-100 text-red-800'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const isExpiringSoon = (expiryDate: string) => {
    if (!expiryDate) return false
    const expiry = new Date(expiryDate)
    const now = new Date()
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
    return expiry <= thirtyDaysFromNow && expiry > now
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Documents & Attachments</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-16 bg-gray-200 rounded"></div>
            <div className="h-16 bg-gray-200 rounded"></div>
            <div className="h-16 bg-gray-200 rounded"></div>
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
            <div>
              <CardTitle>Documents & Attachments</CardTitle>
            </div>
            <Button onClick={() => setUploadModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Upload Document
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {documents.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No documents uploaded yet</p>
                <p className="text-sm">Upload documents to track compliance status</p>
              </div>
            ) : (
              <div className="space-y-3">
                {documents.map((document, index) => (
                  <div key={document.id}>
                    {index > 0 && <div className="border-b border-gray-100 my-2" />}
                    <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
                      <div className="flex items-center space-x-3 flex-1 min-w-0">
                        <div className="flex-shrink-0 text-gray-500">
                          <FileText className="h-8 w-8 text-blue-500 opacity-70" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-1">
                            <h4 className="text-sm font-medium text-gray-900 truncate">
                              {document.name}
                            </h4>
                            <Badge variant="secondary" className="text-xs capitalize">
                              {document.type.replace('_', ' ')}
                            </Badge>
                          </div>
                          <div className="flex items-center space-x-4 text-xs text-gray-500">
                            <span className="flex items-center">
                              <FileText className="h-3 w-3 mr-1" />
                              {formatFileSize(document.fileSize)}
                            </span>
                            <span className="flex items-center">
                              <Clock className="h-3 w-3 mr-1" />
                              {new Date(document.uploadedAt).toLocaleDateString()}
                            </span>
                          </div>
                          {document.description && (
                            <p className="text-xs text-gray-500 mt-1 truncate">{document.description}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-1 ml-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => window.open(document.url, '_blank')}
                          className="h-8 w-8 p-0"
                          title="View"
                        >
                          <Eye className="h-4 w-4 text-gray-500 hover:text-gray-700" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const link = window.document.createElement('a')
                            link.href = document.url
                            link.download = document.name
                            link.click()
                          }}
                          className="h-8 w-8 p-0"
                          title="Download"
                        >
                          <Download className="h-4 w-4 text-gray-500 hover:text-gray-700" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(document)}
                          className="h-8 w-8 p-0"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4 text-gray-500 hover:text-gray-700" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(document.id)}
                          className="h-8 w-8 p-0 hover:bg-red-50"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4 text-red-500 hover:text-red-700" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Upload Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Upload Document</h3>
              <Button variant="ghost" size="sm" onClick={() => setUploadModalOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <Label htmlFor="file">File *</Label>
                <Input
                  id="file"
                  type="file"
                  onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Supported formats: PDF, JPG, PNG, DOC, DOCX (Max 10MB)
                </p>
              </div>

              <div>
                <Label htmlFor="name">Document Name *</Label>
                <Input
                  id="name"
                  value={uploadForm.name}
                  onChange={(e) => setUploadForm({ ...uploadForm, name: e.target.value })}
                  placeholder="Enter document name"
                  required
                />
              </div>

              <div>
                <Label htmlFor="type">Document Type *</Label>
                <Select 
                  value={uploadForm.type} 
                  onValueChange={(value) => setUploadForm({ ...uploadForm, type: value as CarrierDocument['type'] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="insurance">Insurance Certificate</SelectItem>
                    <SelectItem value="registration">DOT Registration</SelectItem>
                    <SelectItem value="license">MC Authority</SelectItem>
                    <SelectItem value="certificate">Safety Certificate</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <textarea
                  id="description"
                  value={uploadForm.description}
                  onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                  placeholder="Optional description"
                  className="w-full p-2 border border-gray-300 rounded-md"
                  rows={3}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  type="submit" 
                  disabled={uploading || !uploadForm.file || !uploadForm.name}
                  className="flex-1"
                >
                  {uploading ? 'Uploading...' : 'Upload Document'}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setUploadModalOpen(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editModalOpen && selectedDocument && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Edit Document</h3>
              <Button variant="ghost" size="sm" onClick={() => setEditModalOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <form onSubmit={handleEdit} className="space-y-4">
              <div>
                <Label htmlFor="editName">Document Name *</Label>
                <Input
                  id="editName"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="editType">Document Type *</Label>
                <Select 
                  value={editForm.type} 
                  onValueChange={(value) => setEditForm({ ...editForm, type: value as CarrierDocument['type'] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="insurance">Insurance Certificate</SelectItem>
                    <SelectItem value="registration">DOT Registration</SelectItem>
                    <SelectItem value="license">MC Authority</SelectItem>
                    <SelectItem value="certificate">Safety Certificate</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="editDescription">Description</Label>
                <textarea
                  id="editDescription"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-md"
                  rows={3}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="submit" disabled={updating} className="flex-1">
                  {updating ? 'Updating...' : 'Update Document'}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setEditModalOpen(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}