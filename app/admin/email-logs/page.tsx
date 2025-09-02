"use client"

import { useState, useEffect, useMemo, Suspense, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import DashboardLayout from "@/components/layout/admin-layout"
import { formatDate } from "@/lib/utils/date-time"
import {
  Search,
  Filter,
  X,
  Eye,
  Mail,
  MailCheck,
  MailX,
  Clock,
  Send,
  AlertCircle,
  CheckCircle,
  Server,
  MoreHorizontal,
  Download,
  Grid,
  LayoutList,
  ArrowUpDown,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Repeat,
  FileText,
  User,
  Hash,
  AlertTriangle
} from "lucide-react"
import { useSearchParams, useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"
import { useIsMobile } from "@/components/ui/mobile-optimizations"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface EmailLog {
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

interface EmailLogStats {
  total_emails: number
  pending_emails: number
  sent_emails: number
  failed_emails: number
  emails_today: number
  emails_this_week: number
  emails_this_month: number
  success_rate: number
  avg_attempts: number
  unique_templates: number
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

// API functions
async function fetchEmailLogs(filters: any) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, String(value))
    }
  })
  
  const response = await fetch(`/api/admin/email-logs?${params}`)
  if (!response.ok) throw new Error('Failed to fetch email logs')
  return response.json()
}

async function fetchEmailLogStats(filters: any) {
  const params = new URLSearchParams({ stats: 'true' })
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, String(value))
    }
  })
  
  const response = await fetch(`/api/admin/email-logs?${params}`)
  if (!response.ok) throw new Error('Failed to fetch email log stats')
  return response.json()
}

async function fetchTemplateTypes() {
  const response = await fetch('/api/admin/email-logs?template_types=true')
  if (!response.ok) throw new Error('Failed to fetch template types')
  return response.json()
}

async function fetchEntityTypes() {
  const response = await fetch('/api/admin/email-logs?entity_types=true')
  if (!response.ok) throw new Error('Failed to fetch entity types')
  return response.json()
}

function AdminEmailLogsContent() {
  const searchParams = useSearchParams()
  const statusParam = searchParams.get("status")
  const router = useRouter()
  const isMobile = useIsMobile()
  const { toast } = useToast()

  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([])
  const [stats, setStats] = useState<EmailLogStats | null>(null)
  const [templateTypes, setTemplateTypes] = useState<string[]>([])
  const [entityTypes, setEntityTypes] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState(statusParam || "all")
  const [templateFilter, setTemplateFilter] = useState("all")
  const [entityFilter, setEntityFilter] = useState("all")
  const [sortBy, setSortBy] = useState("created_at")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const [currentPage, setCurrentPage] = useState(() => {
    const page = searchParams.get('page')
    return page ? parseInt(page) : 1
  })
  const [totalEmailLogs, setTotalEmailLogs] = useState(0)
  const [viewMode, setViewMode] = useState<"table" | "tiles">("table")
  const [pageSize, setPageSize] = useState(() => {
    const limit = searchParams.get('limit')
    return limit ? parseInt(limit) : 20
  })
  const [retryingEmailId, setRetryingEmailId] = useState<string | null>(null)
  const [confirmRetryEmail, setConfirmRetryEmail] = useState<EmailLog | null>(null)

  // Load email logs and stats
  // Navigation helper
  const handleViewDetails = (emailLogId: string) => {
    router.push(`/admin/email-logs/${emailLogId}`)
  }

  // Show confirmation dialog before retry
  const handleShowRetryConfirmation = (emailLog: EmailLog) => {
    setConfirmRetryEmail(emailLog)
  }

  // Retry email functionality
  const handleRetryEmail = async (emailLogId: string) => {
    if (retryingEmailId) return // Prevent multiple concurrent retries
    
    console.log('Starting retry for email:', emailLogId)
    setRetryingEmailId(emailLogId)
    console.log('Set retryingEmailId:', emailLogId)
    // Keep dialog open during loading - don't close it here
    
    try {
      const response = await fetch(`/api/admin/email-logs/${emailLogId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'retry' })
      })

      const data = await response.json()

      if (response.ok && data.success) {
        // Show success toast
        toast({
          title: "Email Resent Successfully!",
          description: "The email has been resent. Check the status in the email logs.",
          variant: "default",
        })
        
        // Refresh the data to show updated status
        await loadData()
        
        // Close dialog only after success
        setConfirmRetryEmail(null)
      } else {
        // Show error toast
        toast({
          title: "Failed to Resend Email",
          description: data.error || 'Unknown error occurred while resending the email.',
          variant: "destructive",
        })
        // Keep dialog open on error so user can retry
      }
    } catch (error) {
      console.error('Error retrying email:', error)
      // Show error toast
      toast({
        title: "Network Error",
        description: 'Failed to connect to server. Please check your connection and try again.',
        variant: "destructive",
      })
      // Keep dialog open on error so user can retry
    } finally {
      setRetryingEmailId(null)
    }
  }

  const loadData = async () => {
    setLoading(true)
    try {
      const filters = {
        status: statusFilter !== "all" ? statusFilter : undefined,
        template_type: templateFilter !== "all" ? templateFilter : undefined,
        entity_type: entityFilter !== "all" ? entityFilter : undefined,
        search: searchTerm || undefined,
        limit: pageSize,
        offset: (currentPage - 1) * pageSize,
        sort_by: sortBy,
        sort_order: sortOrder
      }

      const [emailLogsResult, statsResult] = await Promise.all([
        fetchEmailLogs(filters),
        fetchEmailLogStats({
          status: statusFilter !== "all" ? statusFilter : undefined,
          template_type: templateFilter !== "all" ? templateFilter : undefined,
          search: searchTerm || undefined
        })
      ])

      setEmailLogs(emailLogsResult.email_logs)
      setTotalEmailLogs(emailLogsResult.total)
      setStats(statsResult.stats)
    } catch (error) {
      console.error("Error loading data:", error)
    } finally {
      setLoading(false)
    }
  }

  // Load filter options
  const loadFilterOptions = async () => {
    try {
      const [templatesResult, entitiesResult] = await Promise.all([
        fetchTemplateTypes(),
        fetchEntityTypes()
      ])
      
      setTemplateTypes(templatesResult.template_types || [])
      setEntityTypes(entitiesResult.entity_types || [])
    } catch (error) {
      console.error("Error loading filter options:", error)
    }
  }

  useEffect(() => {
    loadData()
  }, [searchTerm, statusFilter, templateFilter, entityFilter, sortBy, sortOrder, currentPage, pageSize])

  useEffect(() => {
    loadFilterOptions()
  }, [])

  // URL parameter management
  const updateUrlParams = useCallback((params: { page?: number; limit?: number; status?: string }) => {
    const newSearchParams = new URLSearchParams(searchParams.toString())
    
    if (params.page !== undefined) {
      if (params.page === 1) {
        newSearchParams.delete('page')
      } else {
        newSearchParams.set('page', params.page.toString())
      }
    }
    
    if (params.limit !== undefined) {
      if (params.limit === 20) {
        newSearchParams.delete('limit')
      } else {
        newSearchParams.set('limit', params.limit.toString())
      }
    }
    
    if (params.status !== undefined) {
      if (params.status === 'all') {
        newSearchParams.delete('status')
      } else {
        newSearchParams.set('status', params.status)
      }
    }
    
    const newUrl = newSearchParams.toString() ? `?${newSearchParams.toString()}` : '/admin/email-logs'
    router.push(`/admin/email-logs${newUrl.startsWith('?') ? newUrl : `?${newUrl}`}`, { scroll: false })
  }, [router, searchParams])

  // Enhanced search and filtering
  const filteredEmailLogs = useMemo(() => {
    return emailLogs // Server-side filtering is already applied
  }, [emailLogs])

  // Pagination calculations
  const totalPages = Math.ceil(totalEmailLogs / pageSize)
  const startIndex = ((currentPage - 1) * pageSize) + 1
  const endIndex = Math.min(currentPage * pageSize, totalEmailLogs)

  const handleSearch = (term: string) => {
    setSearchTerm(term)
    setCurrentPage(1)
    updateUrlParams({ page: 1 })
  }

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status)
    setCurrentPage(1)
    updateUrlParams({ status, page: 1 })
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    updateUrlParams({ page })
  }

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize)
    setCurrentPage(1)
    updateUrlParams({ limit: newPageSize, page: 1 })
  }

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(field)
      setSortOrder("desc")
    }
    setCurrentPage(1)
    updateUrlParams({ page: 1 })
  }

  const clearFilters = () => {
    setSearchTerm("")
    setStatusFilter("all")
    setTemplateFilter("all")
    setEntityFilter("all")
    setCurrentPage(1)
    
    // Clear all parameters from URL
    router.push('/admin/email-logs', { scroll: false })
  }

  useEffect(() => {
    if (statusParam) {
      setStatusFilter(statusParam)
    }
  }, [statusParam])

  // Auto-switch to tiles on mobile
  useEffect(() => {
    if (isMobile) {
      setViewMode("tiles")
    } else {
      setViewMode("table")
    }
  }, [isMobile])

  if (loading && emailLogs.length === 0) {
    return (
      <DashboardLayout currentPage="email-logs">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="email-logs">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Email Logs Management
            </h1>
            <p className="text-gray-600 mt-1">
              Monitor and manage system email communications
            </p>
          </div>
          <div className="mt-4 sm:mt-0 flex space-x-3">
            <Button variant="outline" className="bg-transparent" onClick={() => loadData()}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Emails</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {stats.total_emails}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">All time</p>
                  </div>
                  <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Mail className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Success Rate</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.success_rate}%</p>
                    <p className="text-xs text-gray-500 mt-1">Delivery rate</p>
                  </div>
                  <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Failed Emails</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.failed_emails}</p>
                    <p className="text-xs text-gray-500 mt-1">Needs attention</p>
                  </div>
                  <div className="h-12 w-12 bg-red-100 rounded-lg flex items-center justify-center">
                    <AlertCircle className="h-6 w-6 text-red-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">This Month</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.emails_this_month}</p>
                    <p className="text-xs text-gray-500 mt-1">Templates: {stats.unique_templates}</p>
                  </div>
                  <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Send className="h-6 w-6 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Enhanced Filters */}
        <Card className="card">
          <CardContent className="p-6">
            {/* Status Tabs */}
            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { key: "all", label: "All", count: stats?.total_emails || 0, icon: Mail },
                { key: "PENDING", label: "Pending", count: stats?.pending_emails || 0, icon: Clock },
                { key: "SENT", label: "Sent", count: stats?.sent_emails || 0, icon: MailCheck },
                { key: "FAILED", label: "Failed", count: stats?.failed_emails || 0, icon: MailX },
              ].map((tab) => {
                const Icon = tab.icon
                return (
                  <Button
                    key={tab.key}
                    variant="outline"
                    size="sm"
                    onClick={() => handleStatusFilter(tab.key)}
                    className={`flex items-center space-x-2 ${
                      statusFilter === tab.key
                        ? "bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                    <Badge variant="secondary" className="ml-1">
                      {tab.count}
                    </Badge>
                  </Button>
                )
              })}
            </div>

            {/* Search and Filters */}
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by email, template type, entity ID, or message..."
                    value={searchTerm}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="pl-10 pr-10"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm("")}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <Select value={templateFilter} onValueChange={setTemplateFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Template Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Templates</SelectItem>
                    {templateTypes.map((template) => (
                      <SelectItem key={template} value={template}>
                        {template}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={entityFilter} onValueChange={setEntityFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Entity Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Entities</SelectItem>
                    {entityTypes.map((entity) => (
                      <SelectItem key={entity} value={entity}>
                        {entity}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {(searchTerm || statusFilter !== "all" || templateFilter !== "all" || entityFilter !== "all") && (
                  <Button variant="outline" onClick={clearFilters} className="flex items-center bg-transparent">
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>

            {/* Filter Summary */}
            {(searchTerm || statusFilter !== "all" || templateFilter !== "all" || entityFilter !== "all") && (
              <div className="mt-3 text-sm text-gray-600">
                Showing {filteredEmailLogs.length} of {totalEmailLogs} email logs
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter !== "all" && ` with status "${statusFilter}"`}
                {templateFilter !== "all" && ` for template "${templateFilter}"`}
                {entityFilter !== "all" && ` for entity "${entityFilter}"`}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Email Logs Table/Tiles */}
        <Card className="card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Email Logs ({totalEmailLogs})</span>
              <div className="flex items-center gap-2">
                {/* View Toggle */}
                <div className="flex items-center border border-gray-300 rounded-md">
                  <Button
                    variant={viewMode === "table" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("table")}
                    className={`rounded-r-none ${viewMode === "table" ? "bg-blue-600 text-white" : "bg-transparent"}`}
                  >
                    <LayoutList className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === "tiles" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("tiles")}
                    className={`rounded-l-none ${viewMode === "tiles" ? "bg-blue-600 text-white" : "bg-transparent"}`}
                  >
                    <Grid className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {viewMode === "table" ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th 
                        className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('recipient_email')}
                      >
                        <div className="flex items-center">
                          Email Details
                          <ArrowUpDown className="h-3 w-3 ml-1" />
                        </div>
                      </th>
                      <th 
                        className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('template_type')}
                      >
                        <div className="flex items-center">
                          Template
                          <ArrowUpDown className="h-3 w-3 ml-1" />
                        </div>
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Related Entity
                      </th>
                      <th 
                        className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('status')}
                      >
                        <div className="flex items-center">
                          Status
                          <ArrowUpDown className="h-3 w-3 ml-1" />
                        </div>
                      </th>
                      <th className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Attempts
                      </th>
                      <th 
                        className="text-left py-3 px-6 text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('created_at')}
                      >
                        <div className="flex items-center">
                          Created
                          <ArrowUpDown className="h-3 w-3 ml-1" />
                        </div>
                      </th>
                      <th className="relative py-3 px-6">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>

                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredEmailLogs.map((log) => {
                      const StatusIcon = getStatusIcon(log.status)
                      const TemplateIcon = getTemplateIcon(log.templateType)
                      return (
                        <tr key={log.id} className="hover:bg-gray-50 h-16">
                          <td className="py-3 px-6">
                            <div className="space-y-0.5">
                              <p className="text-sm font-medium text-gray-900 leading-tight truncate max-w-[200px]">
                                {log.recipientEmail}
                              </p>
                              <p className="text-xs text-gray-500 leading-tight truncate max-w-[200px]">
                                Key: {log.emailKey}
                              </p>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="flex items-center space-x-2">
                              <TemplateIcon className="h-4 w-4 text-gray-400" />
                              <span className="text-sm text-gray-900 truncate max-w-[150px]">
                                {log.templateType}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="space-y-0.5">
                              {log.relatedEntityType && (
                                <p className="text-sm text-gray-900 leading-tight">
                                  {log.relatedEntityType}
                                </p>
                              )}
                              {log.relatedEntityId && (
                                <p className="text-xs text-gray-500 leading-tight truncate max-w-[120px]">
                                  ID: {log.relatedEntityId}
                                </p>
                              )}
                              {!log.relatedEntityType && !log.relatedEntityId && (
                                <span className="text-sm text-gray-400 italic">None</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <Badge className={`status-badge ${getStatusColor(log.status)} text-xs px-2 py-1 whitespace-nowrap`}>
                              <StatusIcon className="h-3 w-3 mr-1" />
                              {log.status}
                            </Badge>
                          </td>
                          <td className="py-3 px-6">
                            <div className="flex items-center space-x-1">
                              <span className="text-sm font-medium text-gray-900">{log.attempts}</span>
                              {log.attempts > 1 && (
                                <Repeat className="h-3 w-3 text-orange-500" />
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <div className="space-y-0.5">
                              <div className="flex items-center text-sm text-gray-600 leading-tight">
                                <Calendar className="h-3 w-3 mr-1" />
                                {formatDate(log.createdAt)}
                              </div>
                              {log.sentAt && (
                                <p className="text-xs text-gray-400 leading-tight">
                                  Sent: {formatDate(log.sentAt)}
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-6">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem onClick={() => handleViewDetails(log.id)}>
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Details
                                </DropdownMenuItem>
                                {log.status === 'FAILED' && (
                                  <DropdownMenuItem 
                                    onClick={() => handleShowRetryConfirmation(log)}
                                    disabled={retryingEmailId === log.id}
                                  >
                                    <Repeat className="h-4 w-4 mr-2" />
                                    {retryingEmailId === log.id ? 'Sending...' : 'Send Again'}
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem>
                                  <Download className="h-4 w-4 mr-2" />
                                  Export
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredEmailLogs.map((log) => {
                    const StatusIcon = getStatusIcon(log.status)
                    const TemplateIcon = getTemplateIcon(log.templateType)
                    return (
                      <div key={log.id} className="border rounded-lg overflow-hidden transition-all duration-200 border-gray-200">
                        <div className="p-4">
                          {/* Header with status */}
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                              <TemplateIcon className="h-4 w-4 text-gray-400" />
                              <span className="font-medium text-gray-900 truncate">
                                {log.templateType}
                              </span>
                            </div>
                            <Badge className={`${getStatusColor(log.status)} text-xs px-2 py-1`}>
                              <StatusIcon className="h-3 w-3 mr-1" />
                              {log.status}
                            </Badge>
                          </div>

                          {/* Email info */}
                          <div className="mb-3">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {log.recipientEmail}
                            </p>
                            <p className="text-xs text-gray-500">
                              Key: {log.emailKey}
                            </p>
                          </div>

                          {/* Entity info */}
                          {(log.relatedEntityType || log.relatedEntityId) && (
                            <div className="flex items-start mb-3">
                              <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                                <Hash className="h-3 w-3 text-blue-600" />
                              </div>
                              <div>
                                <p className="text-xs text-gray-700">
                                  {log.relatedEntityType}: {log.relatedEntityId}
                                </p>
                              </div>
                            </div>
                          )}

                          {/* Attempts and error */}
                          <div className="flex items-start mb-3">
                            <div className="w-5 h-5 bg-orange-100 rounded-full flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                              <Repeat className="h-3 w-3 text-orange-600" />
                            </div>
                            <div>
                              <p className="text-xs text-gray-700">
                                Attempts: {log.attempts}
                              </p>
                              {log.errorMessage && (
                                <p className="text-xs text-red-500 truncate">
                                  Error: {log.errorMessage}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Action buttons */}
                          <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                            <div className="text-xs text-gray-500 flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatDate(log.createdAt)}
                            </div>
                            <div className="flex space-x-1">
                              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Button>
                              {log.status === 'FAILED' && (
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="h-7 px-2 text-xs"
                                  onClick={() => handleShowRetryConfirmation(log)}
                                  disabled={retryingEmailId === log.id}
                                >
                                  <Repeat className="h-3 w-3 mr-1" />
                                  {retryingEmailId === log.id ? 'Sending...' : 'Resend Email'}
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {filteredEmailLogs.length === 0 && (
          <Card className="card">
            <CardContent className="p-6">
              <div className="text-center py-12">
                <Mail className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No email logs found</h3>
                <p className="text-gray-500 mb-6">
                  {searchTerm || statusFilter !== "all" || templateFilter !== "all" || entityFilter !== "all"
                    ? "Try adjusting your search or filter criteria."
                    : "Email logs will appear here as emails are sent."}
                </p>
                {searchTerm || statusFilter !== "all" || templateFilter !== "all" || entityFilter !== "all" ? (
                  <Button variant="outline" onClick={clearFilters}>
                    <X className="h-4 w-4 mr-2" />
                    Clear Filters
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Pagination */}
        {totalEmailLogs > 0 && (
          <Card className="bg-white border border-gray-200 rounded-xl shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-sm text-gray-600">
                    Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, totalEmailLogs)} of {totalEmailLogs} email logs
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">Show:</span>
                    <Select value={pageSize.toString()} onValueChange={(value) => handlePageSizeChange(parseInt(value))} disabled={loading}>
                      <SelectTrigger className="w-20 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="20">20</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                      </SelectContent>
                    </Select>
                    <span className="text-sm text-gray-600">per page</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1 || loading}
                    className="h-8 px-3"
                  >
                    {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <ChevronLeft className="h-3 w-3" />}
                    Previous
                  </Button>
                  
                  <div className="flex items-center gap-1 mx-2">
                    {/* Page numbers */}
                    {Array.from({ length: Math.min(5, Math.ceil(totalEmailLogs / pageSize)) }, (_, i) => {
                      const totalPages = Math.ceil(totalEmailLogs / pageSize)
                      let pageNum
                      if (totalPages <= 5) {
                        pageNum = i + 1
                      } else if (currentPage <= 3) {
                        pageNum = i + 1
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i
                      } else {
                        pageNum = currentPage - 2 + i
                      }
                      
                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => handlePageChange(pageNum)}
                          disabled={loading}
                          className="h-8 w-8 p-0 text-xs"
                        >
                          {pageNum}
                        </Button>
                      )
                    })}
                    
                    {Math.ceil(totalEmailLogs / pageSize) > 5 && currentPage < Math.ceil(totalEmailLogs / pageSize) - 2 && (
                      <>
                        <span className="text-xs text-gray-400 mx-1">...</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePageChange(Math.ceil(totalEmailLogs / pageSize))}
                          disabled={loading}
                          className="h-8 w-8 p-0 text-xs"
                        >
                          {Math.ceil(totalEmailLogs / pageSize)}
                        </Button>
                      </>
                    )}
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === Math.ceil(totalEmailLogs / pageSize) || loading}
                    className="h-8 px-3"
                  >
                    Next
                    {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <ChevronRight className="h-3 w-3" />}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Confirmation Dialog for Resend Email */}
        <AlertDialog 
          open={!!confirmRetryEmail} 
          onOpenChange={(open) => {
            // Only allow closing when not loading
            console.log('AlertDialog onOpenChange:', { open, retryingEmailId, confirmRetryEmail: !!confirmRetryEmail })
            if (!open && !retryingEmailId) {
              console.log('Closing dialog - no retry in progress')
              setConfirmRetryEmail(null)
            } else if (!open && retryingEmailId) {
              console.log('Preventing dialog close - retry in progress')
              // Don't close - keep dialog open
              return false
            }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {retryingEmailId === confirmRetryEmail?.id ? 'Sending Email...' : 'Resend Email'}
              </AlertDialogTitle>
              <AlertDialogDescription className="space-y-2">
                {retryingEmailId === confirmRetryEmail?.id ? (
                  <div className="flex items-center space-x-2 text-blue-600">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    <span>Processing your request to resend the email...</span>
                  </div>
                ) : (
                  <p>This will attempt to resend the email that previously failed. Are you sure you want to continue?</p>
                )}
                
                {confirmRetryEmail && (
                  <div className="bg-gray-50 p-3 rounded-md space-y-1 text-sm">
                    <div><strong>Recipient:</strong> {confirmRetryEmail.recipientEmail}</div>
                    <div><strong>Template:</strong> {confirmRetryEmail.templateType}</div>
                    <div><strong>Current Attempts:</strong> {confirmRetryEmail.attempts}</div>
                    {confirmRetryEmail.errorMessage && (
                      <div><strong>Last Error:</strong> {confirmRetryEmail.errorMessage}</div>
                    )}
                  </div>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={!!retryingEmailId}>Cancel</AlertDialogCancel>
              <Button
                onClick={() => confirmRetryEmail && handleRetryEmail(confirmRetryEmail.id)}
                disabled={!!retryingEmailId}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {retryingEmailId === confirmRetryEmail?.id ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Sending...
                  </>
                ) : (
                  <>
                    <Repeat className="h-4 w-4 mr-2" />
                    Resend Email
                  </>
                )}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  )
}

function EmailLogsPageFallback() {
  return (
    <DashboardLayout currentPage="email-logs">
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    </DashboardLayout>
  )
}

export default function AdminEmailLogsPage() {
  return (
    <Suspense fallback={<EmailLogsPageFallback />}>
      <AdminEmailLogsContent />
    </Suspense>
  )
}