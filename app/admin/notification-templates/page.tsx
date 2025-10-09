'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Search, Filter, MoreHorizontal, Edit, Copy, Trash2, Eye, ArrowLeft, Save } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import AdminLayout from '@/components/layout/admin-layout'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'

interface NotificationTemplate {
  id: number
  template_id: string
  name: string
  description?: string
  category: 'customer' | 'carrier' | 'admin' | 'system'
  trigger: string
  subject: string
  htmlBody: string
  textBody: string
  status: 'active' | 'inactive' | 'draft' | 'archived'
  version: number
  is_default: boolean
  created_at: string
  updated_at: string
  users_notification_templates_created_byTousers: {
    id: number
    firstName: string
    lastName: string
    email: string
  }
  users_notification_templates_organization_idTousers?: {
    id: number
    firstName: string
    lastName: string
    email: string
  }
  template_history: Array<{
    id: number
    version: number
    name: string
    subject: string
    change_reason?: string
    created_at: string
    users: {
      id: number
      firstName: string
      lastName: string
      email: string
    }
  }>
  template_usage_logs: Array<{
    id: number
    template_version: number
    email_log_id?: string
    variables_used?: any
    created_at: string
    users: {
      id: number
      firstName: string
      lastName: string
      email: string
    }
  }>
  _count: {
    template_history: number
    template_usage_logs: number
  }
}

interface TemplateStats {
  total_templates: number
  active_templates: number
  inactive_templates: number
  draft_templates: number
  archived_templates: number
  category_stats: Array<{
    category: string
    _count: { id: number }
  }>
  recent_templates: NotificationTemplate[]
}

type ViewMode = 'list' | 'detail' | 'edit' | 'create'

// Available template variables - Comprehensive list from email template service
const TEMPLATE_VARIABLES = {
  customer: [
    { name: '[CUSTOMER_NAME]', description: 'Customer full name' },
    { name: '[CUSTOMER_EMAIL]', description: 'Customer email address' },
    { name: '[CUSTOMER_PHONE]', description: 'Customer phone number' },
    { name: '[COMPANY_NAME]', description: 'Customer company name' }
  ],
  carrier: [
    { name: '[CARRIER_NAME]', description: 'Carrier company name' },
    { name: '[CARRIER_EMAIL]', description: 'Carrier email address' },
    { name: '[CARRIER_PHONE]', description: 'Carrier phone number' },
    { name: '[CARRIER_CONTACT]', description: 'Carrier contact person' }
  ],
  admin: [
    { name: '[ADMIN_NAME]', description: 'Admin full name' },
    { name: '[ADMIN_EMAIL]', description: 'Admin email address' }
  ],
  quote: [
    { name: '[QUOTE_ID]', description: 'Quote identifier' },
    { name: '[QUOTE_LINK]', description: 'Link to view quote' },
    { name: '[PRICE]', description: 'Quote price' },
    { name: '[TIMELINE]', description: 'Estimated transit time' }
  ],
  order: [
    { name: '[ORDER_ID]', description: 'Order identifier' },
    { name: '[ORDER_NUMBER]', description: 'Order number' },
    { name: '[ORDER_LINK]', description: 'Link to view order' },
    { name: '[ORDER_STATUS]', description: 'Current order status' },
    { name: '[CUSTOMER_ORDER_LINK]', description: 'Customer-specific order link' },
    { name: '[CARRIER_ORDER_LINK]', description: 'Carrier-specific order link' }
  ],
  vehicle: [
    { name: '[VEHICLE_DETAILS]', description: 'Vehicle description (year, make, model)' },
    { name: '[VEHICLE_YEAR]', description: 'Vehicle year' },
    { name: '[VEHICLE_MAKE]', description: 'Vehicle make' },
    { name: '[VEHICLE_MODEL]', description: 'Vehicle model' },
    { name: '[VEHICLE_VIN]', description: 'Vehicle VIN number' }
  ],
  pickup: [
    { name: '[PICKUP_ADDRESS]', description: 'Full pickup address' },
    { name: '[PICKUP_LOCATION]', description: 'Pickup location (city, state)' },
    { name: '[PICKUP_CITY]', description: 'Pickup city' },
    { name: '[PICKUP_STATE]', description: 'Pickup state/province' },
    { name: '[PICKUP_ZIP]', description: 'Pickup postal code' },
    { name: '[PICKUP_CONTACT]', description: 'Pickup contact information' }
  ],
  delivery: [
    { name: '[DELIVERY_ADDRESS]', description: 'Full delivery address' },
    { name: '[DELIVERY_LOCATION]', description: 'Delivery location (city, state)' },
    { name: '[DELIVERY_CITY]', description: 'Delivery city' },
    { name: '[DELIVERY_STATE]', description: 'Delivery state/province' },
    { name: '[DELIVERY_ZIP]', description: 'Delivery postal code' },
    { name: '[DELIVERY_CONTACT]', description: 'Delivery contact information' }
  ],
  dates: [
    { name: '[PICKUP_DATE]', description: 'Pickup date' },
    { name: '[DELIVERY_DATE]', description: 'Delivery date' },
    { name: '[ESTIMATED_PICKUP_DATE]', description: 'Estimated pickup date' },
    { name: '[ESTIMATED_DELIVERY_DATE]', description: 'Estimated delivery date' },
    { name: '[CURRENT_PICKUP_DATE]', description: 'Current pickup date' },
    { name: '[CURRENT_DELIVERY_DATE]', description: 'Current delivery date' },
    { name: '[CURRENT_ACTUAL_PICKUP_DATE]', description: 'Actual pickup date' },
    { name: '[CURRENT_ACTUAL_DELIVERY_DATE]', description: 'Actual delivery date' },
    { name: '[ETA_DATE]', description: 'Estimated time of arrival' }
  ],
  invoice: [
    { name: '[INVOICE_ID]', description: 'Invoice identifier' },
    { name: '[INVOICE_LINK]', description: 'Link to view invoice' },
    { name: '[AMOUNT]', description: 'Invoice amount' },
    { name: '[AMOUNT_PAID]', description: 'Amount paid' },
    { name: '[PAYMENT_DATE]', description: 'Payment date' },
    { name: '[PAYMENT_METHOD]', description: 'Payment method' }
  ],
  contact: [
    { name: '[CONTACT_NAME]', description: 'Contact person name' },
    { name: '[CONTACT_EMAIL]', description: 'Contact person email' },
    { name: '[CONTACT_PHONE]', description: 'Contact person phone' },
    { name: '[CONTACT_ROLE]', description: 'Contact person role' }
  ],
  links: [
    { name: '[CARRIER_QUOTE_LINK]', description: 'Link for carriers to submit quotes' },
    { name: '[TRACKING_LINK]', description: 'Link to track order' },
    { name: '[VERIFICATION_LINK]', description: 'Email verification link' },
    { name: '[RESET_LINK]', description: 'Password reset link' },
    { name: '[CUSTOMER_LINK]', description: 'Customer profile link' }
  ],
  custom: [
    { name: '[CUSTOM_SUBJECT]', description: 'Custom email subject' },
    { name: '[CUSTOM_MESSAGE]', description: 'Custom message content' },
    { name: '[CUSTOM_CONTENT]', description: 'Custom HTML content' },
    { name: '[UPDATED_DATES]', description: 'Updated date information' }
  ],
  missed_pickup: [
    { name: '[DAYS_OVERDUE]', description: 'Number of days overdue' },
    { name: '[ESTIMATED_PICKUP_DATE]', description: 'Original estimated pickup date' }
  ],
  system: [
    { name: '[BASE_URL]', description: 'Application base URL' },
    { name: '[COMPANY_PHONE]', description: 'Company phone number' },
    { name: '[COMPANY_EMAIL]', description: 'Company email address' },
    { name: '[SUPPORT_EMAIL]', description: 'Support email address' },
    { name: '[DISPATCH_EMAIL]', description: 'Dispatch team email' },
    { name: '[DISPATCH_PHONE]', description: 'Dispatch team phone' }
  ]
}

export default function NotificationTemplatesPage() {
  const router = useRouter()
  
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null)
  const [templates, setTemplates] = useState<NotificationTemplate[]>([])
  const [selectedTemplate, setSelectedTemplate] = useState<NotificationTemplate | null>(null)
  const [stats, setStats] = useState<TemplateStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false)
  const [templateToDelete, setTemplateToDelete] = useState<number | null>(null)
  const [templateToDuplicate, setTemplateToDuplicate] = useState<NotificationTemplate | null>(null)
  const [duplicateLoading, setDuplicateLoading] = useState(false)
  const [duplicatingTemplateId, setDuplicatingTemplateId] = useState<number | null>(null)

  // Fetch templates
  const fetchTemplates = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        search,
        category,
        status,
        page: page.toString(),
        limit: '10'
      })
      
      const response = await fetch(`/api/admin/notification-templates?${params}`)
      const data = await response.json()
      
      if (data.success) {
        setTemplates(data.templates)
        setTotalPages(data.pagination.totalPages)
      } else {
        toast.error('Failed to fetch templates')
      }
    } catch (error) {
      console.error('Error fetching templates:', error)
      toast.error('Failed to fetch templates')
    } finally {
      setLoading(false)
    }
  }

  // Fetch template details
  const fetchTemplateDetails = async (id: number) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/admin/notification-templates/${id}`)
      const data = await response.json()
      
      if (data.success) {
        setSelectedTemplate(data.template)
      } else {
        toast.error('Failed to fetch template details')
        setViewMode('list')
      }
    } catch (error) {
      console.error('Error fetching template details:', error)
      toast.error('Failed to fetch template details')
      setViewMode('list')
    } finally {
      setLoading(false)
    }
  }

  // Fetch stats
  const fetchStats = async () => {
    try {
      const response = await fetch('/api/admin/notification-templates?stats=true')
      const data = await response.json()
      
      if (data.success) {
        setStats(data.stats)
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }

  // Load data based on view mode
  useEffect(() => {
    if (viewMode === 'list') {
      fetchTemplates()
      fetchStats()
    } else if (viewMode === 'detail' && selectedTemplateId) {
      fetchTemplateDetails(selectedTemplateId)
    } else if (viewMode === 'edit' && selectedTemplateId) {
      fetchTemplateDetails(selectedTemplateId)
    }
  }, [viewMode, selectedTemplateId, search, category, status, page])

  // Navigation helpers
  const navigateToList = () => {
    setViewMode('list')
    setSelectedTemplate(null)
    setSelectedTemplateId(null)
  }

  const navigateToDetail = (id: number) => {
    setSelectedTemplateId(id)
    setViewMode('detail')
  }

  const navigateToEdit = (id: number) => {
    setSelectedTemplateId(id)
    setViewMode('edit')
  }

  const navigateToCreate = () => {
    setViewMode('create')
  }

  // Delete template
  const handleDelete = (templateId: number) => {
    setTemplateToDelete(templateId)
    setShowDeleteDialog(true)
  }

  const confirmDelete = async () => {
    if (!templateToDelete) return

    try {
      const response = await fetch(`/api/admin/notification-templates/${templateToDelete}`, {
        method: 'DELETE'
      })
      const data = await response.json()
      
      if (data.success) {
        toast.success('Template deleted successfully')
        fetchTemplates()
        fetchStats()
        if (viewMode === 'detail' || viewMode === 'edit') {
          navigateToList()
        }
      } else {
        toast.error(data.error || 'Failed to delete template')
      }
    } catch (error) {
      console.error('Error deleting template:', error)
      toast.error('Failed to delete template')
    } finally {
      setShowDeleteDialog(false)
      setTemplateToDelete(null)
    }
  }

  // Duplicate template
  const handleDuplicate = (template: NotificationTemplate) => {
    setTemplateToDuplicate(template)
    setDuplicatingTemplateId(template.id)
    setShowDuplicateDialog(true)
  }

  const confirmDuplicate = async () => {
    if (!templateToDuplicate) return

    setDuplicateLoading(true)
    try {
      const response = await fetch(`/api/admin/notification-templates/${templateToDuplicate.id}/duplicate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          template_id: `${templateToDuplicate.template_id}_copy_${Date.now()}`,
          name: `${templateToDuplicate.name} (Copy)`,
          status: 'draft'
        })
      })
      const data = await response.json()
      
      if (data.success) {
        toast.success('Template duplicated successfully')
        fetchTemplates()
        fetchStats()
      } else {
        toast.error(data.error || 'Failed to duplicate template')
      }
    } catch (error) {
      console.error('Error duplicating template:', error)
      toast.error('Failed to duplicate template')
    } finally {
      setDuplicateLoading(false)
      setDuplicatingTemplateId(null)
      setShowDuplicateDialog(false)
      setTemplateToDuplicate(null)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800'
      case 'inactive': return 'bg-gray-100 text-gray-800'
      case 'draft': return 'bg-yellow-100 text-yellow-800'
      case 'archived': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'customer': return 'bg-blue-100 text-blue-800'
      case 'carrier': return 'bg-purple-100 text-purple-800'
      case 'admin': return 'bg-orange-100 text-orange-800'
      case 'system': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  // Render list view
  const renderListView = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Notification Templates</h1>
          <p className="text-muted-foreground">
            Manage email and notification templates for your organization
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Template
        </Button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Templates</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_templates}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.active_templates}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Draft</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{stats.draft_templates}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Inactive</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-600">{stats.inactive_templates}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Archived</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.archived_templates}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search templates..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="w-full sm:w-48">
              <Label htmlFor="category">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="customer">Customer</SelectItem>
                  <SelectItem value="carrier">Carrier</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-48">
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Templates Table */}
      <Card>
        <CardHeader>
          <CardTitle>Templates</CardTitle>
          <CardDescription>
            Manage your notification templates
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Template</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead>Usage</TableHead>
                    <TableHead>Created By</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {templates.map((template) => (
                    <TableRow key={template.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{template.name}</div>
                          <div className="text-sm text-muted-foreground">
                            ID: {template.template_id}
                          </div>
                          {template.description && (
                            <div className="text-sm text-muted-foreground mt-1">
                              {template.description}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getCategoryColor(template.category)}>
                          {template.category}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(template.status)}>
                          {template.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span>v{template.version}</span>
                          {template.is_default && (
                            <Badge variant="secondary" className="text-xs">
                              Default
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>Used: {template._count.template_usage_logs}</div>
                          <div>History: {template._count.template_history}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {template.users_notification_templates_created_byTousers.firstName}{' '}
                          {template.users_notification_templates_created_byTousers.lastName}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground">
                          {new Date(template.updated_at).toLocaleDateString()}
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => navigateToDetail(template.id)}>
                              <Eye className="h-4 w-4 mr-2" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => navigateToEdit(template.id)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleDuplicate(template)}
                              disabled={duplicatingTemplateId === template.id}
                            >
                              {duplicatingTemplateId === template.id ? (
                                <>
                                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2"></div>
                                  Duplicating...
                                </>
                              ) : (
                                <>
                                  <Copy className="h-4 w-4 mr-2" />
                                  Duplicate
                                </>
                              )}
                            </DropdownMenuItem>
                            {!template.is_default && (
                              <DropdownMenuItem 
                                onClick={() => handleDelete(template.id)}
                                className="text-red-600"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(page - 1)}
                      disabled={page === 1}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(page + 1)}
                      disabled={page === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )

  // Render detail view
  const renderDetailView = () => {
    if (!selectedTemplate) return null

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="sm" onClick={navigateToList}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold">{selectedTemplate.name}</h1>
              <p className="text-muted-foreground">
                Template ID: {selectedTemplate.template_id}
              </p>
            </div>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" onClick={() => navigateToEdit(selectedTemplate.id)}>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
            <Button 
              variant="outline" 
              onClick={() => handleDuplicate(selectedTemplate)}
              disabled={duplicatingTemplateId === selectedTemplate.id}
            >
              {duplicatingTemplateId === selectedTemplate.id ? (
                <>
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2"></div>
                  Duplicating...
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 mr-2" />
                  Duplicate
                </>
              )}
            </Button>
            {!selectedTemplate.is_default && (
              <Button variant="destructive" onClick={() => handleDelete(selectedTemplate.id)}>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            )}
          </div>
        </div>

        {/* Template Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Status</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge className={getStatusColor(selectedTemplate.status)}>
                {selectedTemplate.status}
              </Badge>
              {selectedTemplate.is_default && (
                <Badge variant="secondary" className="ml-2">
                  Default
                </Badge>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Category</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge className={getCategoryColor(selectedTemplate.category)}>
                {selectedTemplate.category}
              </Badge>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Version</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">v{selectedTemplate.version}</div>
            </CardContent>
          </Card>
        </div>

        {/* Template Details */}
        <Tabs defaultValue="details" className="space-y-4">
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="history">
              History ({selectedTemplate._count.template_history})
            </TabsTrigger>
            <TabsTrigger value="usage">
              Usage ({selectedTemplate._count.template_usage_logs})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Template Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Template ID</label>
                    <p className="text-sm">{selectedTemplate.template_id}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Trigger</label>
                    <p className="text-sm">{selectedTemplate.trigger}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Subject</label>
                    <p className="text-sm">{selectedTemplate.subject}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Created By</label>
                    <p className="text-sm">
                      {selectedTemplate.users_notification_templates_created_byTousers.firstName}{' '}
                      {selectedTemplate.users_notification_templates_created_byTousers.lastName}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Created At</label>
                    <p className="text-sm">{new Date(selectedTemplate.created_at).toLocaleString()}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Updated At</label>
                    <p className="text-sm">{new Date(selectedTemplate.updated_at).toLocaleString()}</p>
                  </div>
                </div>
                {selectedTemplate.description && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Description</label>
                    <p className="text-sm mt-1">{selectedTemplate.description}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="content" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>HTML Content</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-sm bg-muted p-4 rounded overflow-auto max-h-96">
                  {selectedTemplate.htmlBody}
                </pre>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Text Content</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-sm bg-muted p-4 rounded overflow-auto max-h-96">
                  {selectedTemplate.textBody}
                </pre>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Version History</CardTitle>
                <CardDescription>
                  Track changes made to this template over time
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Version</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Changed By</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedTemplate.template_history.map((history) => (
                      <TableRow key={history.id}>
                        <TableCell>
                          <Badge variant="outline">v{history.version}</Badge>
                        </TableCell>
                        <TableCell>{history.name}</TableCell>
                        <TableCell className="max-w-xs truncate">{history.subject}</TableCell>
                        <TableCell>
                          {history.users.firstName} {history.users.lastName}
                        </TableCell>
                        <TableCell>{history.change_reason || 'No reason provided'}</TableCell>
                        <TableCell>
                          {new Date(history.created_at).toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="usage" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Usage Logs</CardTitle>
                <CardDescription>
                  Track when and how this template has been used
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Version</TableHead>
                      <TableHead>Used By</TableHead>
                      <TableHead>Email Log ID</TableHead>
                      <TableHead>Variables Used</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedTemplate.template_usage_logs.map((usage) => (
                      <TableRow key={usage.id}>
                        <TableCell>
                          <Badge variant="outline">v{usage.template_version}</Badge>
                        </TableCell>
                        <TableCell>
                          {usage.users.firstName} {usage.users.lastName}
                        </TableCell>
                        <TableCell>{usage.email_log_id || 'N/A'}</TableCell>
                        <TableCell>
                          {usage.variables_used ? (
                            <pre className="text-xs bg-muted p-1 rounded">
                              {JSON.stringify(usage.variables_used, null, 2)}
                            </pre>
                          ) : (
                            'None'
                          )}
                        </TableCell>
                        <TableCell>
                          {new Date(usage.created_at).toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    )
  }

  // Render edit view
  const renderEditView = () => {
    if (!selectedTemplate) return null

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="sm" onClick={() => navigateToDetail(selectedTemplate.id)}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold">Edit Template</h1>
              <p className="text-muted-foreground">
                {selectedTemplate.name} (v{selectedTemplate.version})
              </p>
            </div>
          </div>
        </div>

        {/* Template Editor */}
        <TemplateEditor 
          template={selectedTemplate}
          onSave={() => {
            toast.success('Template updated successfully')
            navigateToDetail(selectedTemplate.id)
          }}
          onCancel={() => navigateToDetail(selectedTemplate.id)}
        />
      </div>
    )
  }

  return (
    <AdminLayout currentPage="notification-templates">
      {loading && viewMode !== 'list' ? (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <>
          {viewMode === 'list' && renderListView()}
          {viewMode === 'detail' && renderDetailView()}
          {viewMode === 'edit' && renderEditView()}
        </>
      )}

      {/* Create Template Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Template</DialogTitle>
            <DialogDescription>
              Create a new notification template for your organization
            </DialogDescription>
          </DialogHeader>
          <CreateTemplateForm 
            onSuccess={() => {
              setShowCreateDialog(false)
              fetchTemplates()
              fetchStats()
            }}
            onCancel={() => setShowCreateDialog(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Template</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this template? This action cannot be undone and will permanently remove the template and all its history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Delete Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Duplicate Confirmation Dialog */}
      <Dialog open={showDuplicateDialog} onOpenChange={setShowDuplicateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Duplicate Template</DialogTitle>
            <DialogDescription>
              {templateToDuplicate && (
                <>
                  Are you sure you want to duplicate the template <strong>"{templateToDuplicate.name}"</strong>?
                  <br /><br />
                  This will create a new template with the name <strong>"{templateToDuplicate.name} (Copy)"</strong> and set it to draft status.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setShowDuplicateDialog(false)
                setDuplicatingTemplateId(null)
              }}
              disabled={duplicateLoading}
            >
              Cancel
            </Button>
            <Button 
              onClick={confirmDuplicate}
              disabled={duplicateLoading}
            >
              {duplicateLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Duplicating...
                </>
              ) : (
                'Duplicate Template'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  )
}

// Create Template Form Component
function CreateTemplateForm({ onSuccess, onCancel }: { onSuccess: () => void, onCancel: () => void }) {
  const [formData, setFormData] = useState({
    template_id: '',
    name: '',
    description: '',
    category: 'customer' as 'customer' | 'carrier' | 'admin' | 'system',
    trigger: '',
    subject: '',
    htmlBody: '',
    textBody: '',
    status: 'draft' as 'active' | 'inactive' | 'draft' | 'archived',
    is_default: false
  })
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'visual' | 'html' | 'text'>('visual')
  const [isSyncing, setIsSyncing] = useState(false)

  // Convert HTML to plain text
  const htmlToText = (html: string): string => {
    // Create a temporary div to parse HTML
    const temp = document.createElement('div')
    temp.innerHTML = html
    
    // Convert HTML entities and clean up
    let text = temp.textContent || temp.innerText || ''
    
    // Clean up extra whitespace and normalize line breaks
    text = text
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/\n\s*\n/g, '\n\n') // Normalize multiple line breaks
      .trim()
    
    return text
  }

  // Convert plain text to basic HTML
  const textToHtml = (text: string): string => {
    return text
      .replace(/\n/g, '<br>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code>$1</code>')
      .replace(/^# (.*$)/gm, '<h1>$1</h1>') // Headers
      .replace(/^## (.*$)/gm, '<h2>$1</h2>')
      .replace(/^### (.*$)/gm, '<h3>$1</h3>')
      .replace(/^\- (.*$)/gm, '<li>$1</li>') // Bullet points
      .replace(/^\d+\. (.*$)/gm, '<li>$1</li>') // Numbered lists
  }

  // Sync HTML changes to text
  const syncHtmlToText = (html: string) => {
    if (isSyncing) return
    setIsSyncing(true)
    const text = htmlToText(html)
    setFormData(prev => ({ ...prev, textBody: text }))
    setTimeout(() => setIsSyncing(false), 100)
  }

  // Sync text changes to HTML
  const syncTextToHtml = (text: string) => {
    if (isSyncing) return
    setIsSyncing(true)
    const html = textToHtml(text)
    setFormData(prev => ({ ...prev, htmlBody: html }))
    setTimeout(() => setIsSyncing(false), 100)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch('/api/admin/notification-templates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })

      const data = await response.json()

      if (data.success) {
        toast.success('Template created successfully')
        onSuccess()
      } else {
        toast.error(data.error || 'Failed to create template')
      }
    } catch (error) {
      console.error('Error creating template:', error)
      toast.error('Failed to create template')
    } finally {
      setLoading(false)
    }
  }

  const insertVariable = (variable: string) => {
    const textarea = document.getElementById('htmlBody') as HTMLTextAreaElement
    if (textarea) {
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const text = textarea.value
      const before = text.substring(0, start)
      const after = text.substring(end, text.length)
      const newText = before + variable + after
      
      setFormData({ ...formData, htmlBody: newText })
      
      // Focus back to textarea
      setTimeout(() => {
        textarea.focus()
        textarea.setSelectionRange(start + variable.length, start + variable.length)
      }, 0)
    }
  }

  return (
    <div className="space-y-6">
      {/* Basic Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <Label htmlFor="template_id">Template ID *</Label>
            <Input
              id="template_id"
              value={formData.template_id}
              onChange={(e) => setFormData({ ...formData, template_id: e.target.value })}
              placeholder="e.g., welcome_email"
              required
            />
          </div>
          <div>
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Welcome Email"
              required
            />
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe this template..."
              rows={3}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <Label htmlFor="category">Category *</Label>
            <Select value={formData.category} onValueChange={(value: any) => setFormData({ ...formData, category: value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="customer">Customer</SelectItem>
                <SelectItem value="carrier">Carrier</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="trigger">Trigger *</Label>
            <Input
              id="trigger"
              value={formData.trigger}
              onChange={(e) => setFormData({ ...formData, trigger: e.target.value })}
              placeholder="e.g., user_registration"
              required
            />
          </div>
          <div>
            <Label htmlFor="subject">Subject *</Label>
            <Input
              id="subject"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              placeholder="Email subject line"
              required
            />
          </div>
        </div>
      </div>

      {/* Template Content Editor */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Variables Panel */}
        <div className="xl:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Available Variables</CardTitle>
              <CardDescription>
                Click to insert variables into your template
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-80">
                <div className="space-y-4">
                  {Object.entries(TEMPLATE_VARIABLES).map(([category, variables]) => (
                    <div key={category}>
                      <h4 className="font-medium text-sm text-muted-foreground mb-2 capitalize">
                        {category} Variables
                      </h4>
                      <div className="space-y-1">
                        {variables.map((variable) => (
                          <Button
                            key={variable.name}
                            variant="outline"
                            size="sm"
                            className="w-full justify-start text-xs h-auto p-2"
                            onClick={() => insertVariable(variable.name)}
                          >
                            <div className="text-left">
                              <div className="font-mono text-xs">{variable.name}</div>
                              <div className="text-xs text-muted-foreground">
                                {variable.description}
                              </div>
                            </div>
                          </Button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Editor Panel */}
        <div className="xl:col-span-4">
          <Tabs value={activeTab} onValueChange={(value: any) => setActiveTab(value)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="visual">Visual Editor</TabsTrigger>
              <TabsTrigger value="html">HTML Code</TabsTrigger>
              <TabsTrigger value="text">Plain Text</TabsTrigger>
            </TabsList>

            <TabsContent value="visual" className="space-y-4">
              <div>
                <Label htmlFor="htmlBody">Email Content (Visual Editor)</Label>
                <div className="border rounded-md p-4 min-h-80 bg-white">
                  <div className="prose max-w-none">
                    <div 
                      key={formData.htmlBody} // Force re-render when HTML changes
                      contentEditable
                      className="min-h-64 p-4 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                      dangerouslySetInnerHTML={{ __html: formData.htmlBody }}
                      onInput={(e) => {
                        const html = e.currentTarget.innerHTML
                        setFormData({ 
                          ...formData, 
                          htmlBody: html 
                        })
                        syncHtmlToText(html)
                      }}
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Use the variables panel to insert dynamic content. Changes will automatically sync to HTML and plain text formats.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="html" className="space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="htmlBody">HTML Content *</Label>
                  {isSyncing && (
                    <div className="flex items-center gap-1 text-xs text-blue-600">
                      <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      Syncing...
                    </div>
                  )}
                </div>
                <Textarea
                  id="htmlBody"
                  value={formData.htmlBody}
                  onChange={(e) => {
                    setFormData({ ...formData, htmlBody: e.target.value })
                    syncHtmlToText(e.target.value)
                  }}
                  rows={12}
                  placeholder="HTML email content..."
                  className="font-mono text-sm"
                  required
                />
                <p className="text-xs text-muted-foreground mt-2">
                  Write HTML code directly. Changes will automatically sync to plain text. Use variables from the panel on the left.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="text" className="space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="textBody">Plain Text Content *</Label>
                  {isSyncing && (
                    <div className="flex items-center gap-1 text-xs text-blue-600">
                      <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      Syncing...
                    </div>
                  )}
                </div>
                <Textarea
                  id="textBody"
                  value={formData.textBody}
                  onChange={(e) => {
                    setFormData({ ...formData, textBody: e.target.value })
                    syncTextToHtml(e.target.value)
                  }}
                  rows={12}
                  placeholder="Plain text email content..."
                  className="font-mono text-sm"
                  required
                />
                <p className="text-xs text-muted-foreground mt-2">
                  Plain text version of your email. Changes will automatically sync to HTML. Use variables from the panel on the left.
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-4 border-t">
        <div className="flex items-center space-x-2">
          <Switch
            id="is_default"
            checked={formData.is_default}
            onCheckedChange={(checked) => setFormData({ ...formData, is_default: checked })}
          />
          <Label htmlFor="is_default">Set as default template</Label>
        </div>

        <div className="flex space-x-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading} onClick={handleSubmit}>
            {loading ? 'Creating...' : 'Create Template'}
          </Button>
        </div>
      </div>
    </div>
  )
}

// Template Editor Component
function TemplateEditor({ 
  template, 
  onSave, 
  onCancel 
}: { 
  template: NotificationTemplate
  onSave: () => void
  onCancel: () => void 
}) {
  const [formData, setFormData] = useState({
    name: template.name,
    subject: template.subject,
    htmlBody: template.htmlBody,
    textBody: template.textBody,
    change_reason: ''
  })
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'visual' | 'html' | 'text'>('visual')

  const handleSave = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/admin/notification-templates/${template.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })

      const data = await response.json()
      if (data.success) {
        onSave()
      } else {
        toast.error(data.error || 'Failed to update template')
      }
    } catch (error) {
      console.error('Error updating template:', error)
      toast.error('Failed to update template')
    } finally {
      setLoading(false)
    }
  }

  const insertVariable = (variable: string) => {
    const textarea = document.getElementById('htmlBody') as HTMLTextAreaElement
    if (textarea) {
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const text = textarea.value
      const before = text.substring(0, start)
      const after = text.substring(end, text.length)
      const newText = before + variable + after
      
      setFormData({ ...formData, htmlBody: newText })
      
      // Focus back to textarea
      setTimeout(() => {
        textarea.focus()
        textarea.setSelectionRange(start + variable.length, start + variable.length)
      }, 0)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Variables Panel */}
      <div className="lg:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Available Variables</CardTitle>
            <CardDescription>
              Click to insert variables into your template
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-96">
              <div className="space-y-4">
                {Object.entries(TEMPLATE_VARIABLES).map(([category, variables]) => (
                  <div key={category}>
                    <h4 className="font-medium text-sm text-muted-foreground mb-2 capitalize">
                      {category} Variables
                    </h4>
                    <div className="space-y-1">
                      {variables.map((variable) => (
                        <Button
                          key={variable.name}
                          variant="outline"
                          size="sm"
                          className="w-full justify-start text-xs h-auto p-2"
                          onClick={() => insertVariable(variable.name)}
                        >
                          <div className="text-left">
                            <div className="font-mono text-xs">{variable.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {variable.description}
                            </div>
                          </div>
                        </Button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Editor Panel */}
      <div className="lg:col-span-3">
        <Card>
          <CardHeader>
            <CardTitle>Template Editor</CardTitle>
            <CardDescription>
              Edit your template content using the visual editor or HTML
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Template Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Template name"
                />
              </div>
              <div>
                <Label htmlFor="subject">Email Subject</Label>
                <Input
                  id="subject"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder="Email subject line"
                />
              </div>
            </div>

            {/* Editor Tabs */}
            <Tabs value={activeTab} onValueChange={(value: any) => setActiveTab(value)}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="visual">Visual Editor</TabsTrigger>
                <TabsTrigger value="html">HTML Code</TabsTrigger>
                <TabsTrigger value="text">Plain Text</TabsTrigger>
              </TabsList>

              <TabsContent value="visual" className="space-y-4">
                <div>
                  <Label htmlFor="htmlBody">Email Content (Visual Editor)</Label>
                  <div className="border rounded-md p-4 min-h-96 bg-white">
                    <div className="prose max-w-none">
                      <div 
                        contentEditable
                        className="min-h-80 p-4 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        dangerouslySetInnerHTML={{ __html: formData.htmlBody }}
                        onInput={(e) => {
                          setFormData({ 
                            ...formData, 
                            htmlBody: e.currentTarget.innerHTML 
                          })
                        }}
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Use the variables panel to insert dynamic content. This editor supports basic HTML formatting.
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="html" className="space-y-4">
                <div>
                  <Label htmlFor="htmlBody">HTML Content</Label>
                  <Textarea
                    id="htmlBody"
                    value={formData.htmlBody}
                    onChange={(e) => setFormData({ ...formData, htmlBody: e.target.value })}
                    rows={12}
                    placeholder="HTML email content..."
                    className="font-mono text-sm"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Write HTML code directly. Use variables from the panel on the left.
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="text" className="space-y-4">
                <div>
                  <Label htmlFor="textBody">Plain Text Content</Label>
                  <Textarea
                    id="textBody"
                    value={formData.textBody}
                    onChange={(e) => setFormData({ ...formData, textBody: e.target.value })}
                    rows={12}
                    placeholder="Plain text email content..."
                    className="font-mono text-sm"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Plain text version of your email. Use variables from the panel on the left.
                  </p>
                </div>
              </TabsContent>
            </Tabs>

            {/* Change Reason */}
            <div>
              <Label htmlFor="change_reason">Change Reason</Label>
              <Input
                id="change_reason"
                value={formData.change_reason}
                onChange={(e) => setFormData({ ...formData, change_reason: e.target.value })}
                placeholder="Describe what changes you made..."
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={loading}>
                <Save className="h-4 w-4 mr-2" />
                {loading ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}