"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Label } from "@/components/ui/label"
import DashboardLayout from "@/components/layout/admin-layout"
import { formatDate } from "@/lib/utils/date-time"
import { useToast } from "@/hooks/use-toast"
import {
  ArrowLeft,
  Mail,
  MailCheck,
  MailX,
  Clock,
  Send,
  User,
  Calendar,
  Hash,
  FileText,
  AlertTriangle,
  Eye,
  Repeat,
  Download,
  Copy,
  ExternalLink,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  Server,
  MessageSquare,
  Database,
  Zap,
  Shield,
  Truck,
  Plus
} from "lucide-react"

interface EmailLogData {
  id: string
  emailKey: string
  recipientEmail: string
  templateType: string
  relatedEntityType: string | null
  relatedEntityId: string | null
  status: 'PENDING' | 'SENT' | 'FAILED'
  attempts: number
  messageId: string | null
  errorMessage: string | null
  emailData: any
  createdAt: string
  sentAt: string | null
  updatedAt: string
}

const getStatusColor = (status: string) => {
  switch (status.toUpperCase()) {
    case "SENT":
      return "bg-green-100 text-green-800"
    case "PENDING":
      return "bg-yellow-100 text-yellow-800"
    case "FAILED":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const getStatusIcon = (status: string) => {
  switch (status.toUpperCase()) {
    case "SENT":
      return MailCheck
    case "PENDING":
      return Clock
    case "FAILED":
      return MailX
    default:
      return Mail
  }
}

const getTemplateIcon = (templateType: string) => {
  const type = templateType.toLowerCase()
  if (type.includes('quote')) return FileText
  if (type.includes('order')) return User
  if (type.includes('invoice')) return Hash
  if (type.includes('notification')) return AlertTriangle
  return Mail
}

const getRelatedEntityIcon = (entityType: string | null) => {
  if (!entityType) return Database
  const type = entityType.toLowerCase()
  if (type.includes('order')) return User
  if (type.includes('quote')) return FileText
  if (type.includes('invoice')) return Hash
  if (type.includes('notification')) return AlertTriangle
  if (type.includes('carrier')) return Truck
  return Database
}

// API functions
async function fetchEmailLog(id: string) {
  const response = await fetch(`/api/admin/email-logs/${id}`)
  if (!response.ok) throw new Error('Failed to fetch email log')
  return response.json()
}

async function retryEmailLog(id: string) {
  const response = await fetch(`/api/admin/email-logs/${id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'retry' })
  })
  if (!response.ok) throw new Error('Failed to retry email')
  return response.json()
}

function formatEmailData(data: any) {
  if (!data || typeof data !== 'object') return 'N/A'
  
  try {
    // Remove sensitive information before displaying
    const sanitized = { ...data }
    delete sanitized.password
    delete sanitized.token
    delete sanitized.key
    delete sanitized.secret
    
    return JSON.stringify(sanitized, null, 2)
  } catch {
    return 'Invalid JSON data'
  }
}

export default function EmailLogDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [emailLog, setEmailLog] = useState<EmailLogData | null>(null)
  const [loading, setLoading] = useState(true)
  const [retryLoading, setRetryLoading] = useState(false)
  const [showRetryDialog, setShowRetryDialog] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const emailId = params.id as string

  const loadEmailLog = async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await fetchEmailLog(emailId)
      setEmailLog(result.email_log)
    } catch (error) {
      console.error('Error loading email log:', error)
      setError('Failed to load email log')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (emailId) {
      loadEmailLog()
    }
  }, [emailId])

  const handleRetry = async () => {
    try {
      setRetryLoading(true)
      await retryEmailLog(emailId)
      toast({
        title: "Email Retry Queued",
        description: "The email has been marked for retry and will be processed shortly.",
      })
      setShowRetryDialog(false)
      // Reload the email log to get updated status
      await loadEmailLog()
    } catch (error) {
      console.error('Error retrying email:', error)
      toast({
        title: "Error",
        description: "Failed to retry email. Please try again.",
        variant: "destructive",
      })
    } finally {
      setRetryLoading(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast({
      title: "Copied to clipboard",
      description: "Text has been copied to your clipboard.",
    })
  }

  if (loading) {
    return (
      <DashboardLayout currentPage="email-logs">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    )
  }

  if (error || !emailLog) {
    return (
      <DashboardLayout currentPage="email-logs">
        <div className="max-w-4xl mx-auto p-6">
          <div className="text-center py-12">
            <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Email Log Not Found</h3>
            <p className="text-gray-500 mb-6">
              {error || "The email log you're looking for doesn't exist or has been removed."}
            </p>
            <Link href="/admin/email-logs">
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Email Logs
              </Button>
            </Link>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const StatusIcon = getStatusIcon(emailLog.status)
  const TemplateIcon = getTemplateIcon(emailLog.templateType)
  const EntityIcon = getRelatedEntityIcon(emailLog.relatedEntityType)

  return (
    <DashboardLayout currentPage="email-logs">
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link href="/admin/email-logs">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Email Logs
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Email Log Details</h1>
              <p className="text-gray-600">#{emailLog.id}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm" onClick={() => loadEmailLog()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            {emailLog.status === 'FAILED' && (
              <Button variant="outline" size="sm" onClick={() => setShowRetryDialog(true)}>
                <Repeat className="h-4 w-4 mr-2" />
                Retry Email
              </Button>
            )}
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Status Card */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className={`p-3 rounded-full ${getStatusColor(emailLog.status).replace('text-', 'bg-').replace('-800', '-100')}`}>
                  <StatusIcon className={`h-6 w-6 ${getStatusColor(emailLog.status).replace('bg-', 'text-').replace('-100', '-600')}`} />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">{emailLog.templateType}</h2>
                  <p className="text-gray-600">{emailLog.recipientEmail}</p>
                </div>
              </div>
              <div className="text-right">
                <Badge className={`${getStatusColor(emailLog.status)} text-sm px-3 py-1`}>
                  {emailLog.status}
                </Badge>
                <p className="text-sm text-gray-500 mt-1">
                  {emailLog.attempts} attempt{emailLog.attempts !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Content */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="data">Email Data</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Mail className="h-5 w-5 mr-2" />
                    Email Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Email Key</Label>
                    <div className="flex items-center space-x-2 mt-1">
                      <p className="text-sm text-gray-900 break-all">{emailLog.emailKey}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(emailLog.emailKey)}
                        className="h-6 w-6 p-0"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Recipient Email</Label>
                    <p className="text-sm text-gray-900 mt-1">{emailLog.recipientEmail}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Template Type</Label>
                    <div className="flex items-center space-x-2 mt-1">
                      <TemplateIcon className="h-4 w-4 text-gray-400" />
                      <p className="text-sm text-gray-900">{emailLog.templateType}</p>
                    </div>
                  </div>
                  {emailLog.messageId && (
                    <div>
                      <Label className="text-sm font-medium text-gray-500">Message ID</Label>
                      <p className="text-sm text-gray-900 mt-1 break-all">{emailLog.messageId}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Related Entity */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Database className="h-5 w-5 mr-2" />
                    Related Entity
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {emailLog.relatedEntityType && emailLog.relatedEntityId ? (
                    <>
                      <div>
                        <Label className="text-sm font-medium text-gray-500">Entity Type</Label>
                        <div className="flex items-center space-x-2 mt-1">
                          <EntityIcon className="h-4 w-4 text-gray-400" />
                          <p className="text-sm text-gray-900">{emailLog.relatedEntityType}</p>
                        </div>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-gray-500">Entity ID</Label>
                        <div className="flex items-center space-x-2 mt-1">
                          <p className="text-sm text-gray-900">{emailLog.relatedEntityId}</p>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-4">
                      <Database className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">No related entity</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Status Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Shield className="h-5 w-5 mr-2" />
                    Status Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Current Status</Label>
                    <div className="flex items-center space-x-2 mt-1">
                      <StatusIcon className="h-4 w-4" />
                      <Badge className={`${getStatusColor(emailLog.status)} text-xs`}>
                        {emailLog.status}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Attempts</Label>
                    <p className="text-sm text-gray-900 mt-1">{emailLog.attempts}</p>
                  </div>
                  {emailLog.errorMessage && (
                    <div>
                      <Label className="text-sm font-medium text-red-500">Error Message</Label>
                      <div className="mt-1 p-3 bg-red-50 border border-red-200 rounded-md">
                        <p className="text-sm text-red-700">{emailLog.errorMessage}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Timestamps */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Calendar className="h-5 w-5 mr-2" />
                    Timestamps
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Created At</Label>
                    <p className="text-sm text-gray-900 mt-1">{formatDate(emailLog.createdAt)}</p>
                  </div>
                  {emailLog.sentAt && (
                    <div>
                      <Label className="text-sm font-medium text-gray-500">Sent At</Label>
                      <p className="text-sm text-gray-900 mt-1">{formatDate(emailLog.sentAt)}</p>
                    </div>
                  )}
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Updated At</Label>
                    <p className="text-sm text-gray-900 mt-1">{formatDate(emailLog.updatedAt)}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Details Tab */}
          <TabsContent value="details">
            <Card>
              <CardHeader>
                <CardTitle>Technical Details</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableBody>
                    <TableRow>
                      <TableCell className="font-medium">Email ID</TableCell>
                      <TableCell>{emailLog.id}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Email Key</TableCell>
                      <TableCell className="break-all">{emailLog.emailKey}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Recipient Email</TableCell>
                      <TableCell>{emailLog.recipientEmail}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Template Type</TableCell>
                      <TableCell>{emailLog.templateType}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Related Entity Type</TableCell>
                      <TableCell>{emailLog.relatedEntityType || 'N/A'}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Related Entity ID</TableCell>
                      <TableCell>{emailLog.relatedEntityId || 'N/A'}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Status</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(emailLog.status)}>
                          {emailLog.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Attempts</TableCell>
                      <TableCell>{emailLog.attempts}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Message ID</TableCell>
                      <TableCell className="break-all">{emailLog.messageId || 'N/A'}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Error Message</TableCell>
                      <TableCell>
                        {emailLog.errorMessage ? (
                          <div className="p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
                            {emailLog.errorMessage}
                          </div>
                        ) : (
                          'N/A'
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Created At</TableCell>
                      <TableCell>{formatDate(emailLog.createdAt)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Sent At</TableCell>
                      <TableCell>{emailLog.sentAt ? formatDate(emailLog.sentAt) : 'N/A'}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">Updated At</TableCell>
                      <TableCell>{formatDate(emailLog.updatedAt)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Email Data Tab */}
          <TabsContent value="data">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Server className="h-5 w-5 mr-2" />
                  Email Data Payload
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-96 w-full border rounded-md p-4">
                  <pre className="text-sm text-gray-700 whitespace-pre-wrap">
                    {formatEmailData(emailLog.emailData)}
                  </pre>
                </ScrollArea>
                <div className="mt-4 flex justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(formatEmailData(emailLog.emailData))}
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copy Data
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Timeline Tab */}
          <TabsContent value="timeline">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Clock className="h-5 w-5 mr-2" />
                  Email Timeline
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Created */}
                  <div className="flex items-start space-x-3">
                    <div className="p-2 bg-blue-100 rounded-full">
                      <Plus className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Email Created</p>
                      <p className="text-sm text-gray-500">{formatDate(emailLog.createdAt)}</p>
                      <p className="text-sm text-gray-600">Email log entry created in the system</p>
                    </div>
                  </div>

                  {/* Sent */}
                  {emailLog.sentAt && (
                    <div className="flex items-start space-x-3">
                      <div className="p-2 bg-green-100 rounded-full">
                        <Send className="h-4 w-4 text-green-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">Email Sent</p>
                        <p className="text-sm text-gray-500">{formatDate(emailLog.sentAt)}</p>
                        <p className="text-sm text-gray-600">Email successfully sent to recipient</p>
                      </div>
                    </div>
                  )}

                  {/* Failed */}
                  {emailLog.status === 'FAILED' && (
                    <div className="flex items-start space-x-3">
                      <div className="p-2 bg-red-100 rounded-full">
                        <XCircle className="h-4 w-4 text-red-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">Email Failed</p>
                        <p className="text-sm text-gray-500">{formatDate(emailLog.updatedAt)}</p>
                        <p className="text-sm text-gray-600">
                          {emailLog.errorMessage || 'Email failed to send'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Multiple attempts */}
                  {emailLog.attempts > 1 && (
                    <div className="flex items-start space-x-3">
                      <div className="p-2 bg-orange-100 rounded-full">
                        <Repeat className="h-4 w-4 text-orange-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">Multiple Attempts</p>
                        <p className="text-sm text-gray-500">{emailLog.attempts} attempts made</p>
                        <p className="text-sm text-gray-600">Email has been retried multiple times</p>
                      </div>
                    </div>
                  )}

                  {/* Updated */}
                  <div className="flex items-start space-x-3">
                    <div className="p-2 bg-gray-100 rounded-full">
                      <RefreshCw className="h-4 w-4 text-gray-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Last Updated</p>
                      <p className="text-sm text-gray-500">{formatDate(emailLog.updatedAt)}</p>
                      <p className="text-sm text-gray-600">Most recent update to email log</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Retry Confirmation Dialog */}
        <Dialog open={showRetryDialog} onOpenChange={setShowRetryDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Retry Failed Email</DialogTitle>
              <DialogDescription>
                This will mark the email for retry and it will be processed by the email service. 
                The email status will be reset to PENDING and the attempt count will be incremented.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowRetryDialog(false)} disabled={retryLoading}>
                Cancel
              </Button>
              <Button onClick={handleRetry} disabled={retryLoading}>
                {retryLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Retry Email
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}