"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import AdminLayout from "@/components/layout/admin-layout"
import {
  Settings,
  Save,
  RefreshCw,
  Bell,
  Mail,
  Shield,
  Globe,
  Database,
  Key,
  Users,
  CreditCard,
  Truck,
  MapPin,
  Clock,
  AlertTriangle,
  CheckCircle,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Edit,
  Download,
  Upload,
  Server,
  Zap,
  FileText,
  DollarSign,
  Loader2,
} from "lucide-react"

interface SystemSettings {
  company: {
    name: string
    email: string
    phone: string
    address: string
    city: string
    state: string
    zip: string
    tax_id: string
    website: string
  }
  notifications: {
    email_enabled: boolean
    sms_enabled: boolean
    push_enabled: boolean
    quote_notifications: boolean
    order_notifications: boolean
    payment_notifications: boolean
  }
  pricing: {
    base_rate_per_mile: number
    luxury_multiplier: number
    oversized_multiplier: number
    enclosed_multiplier: number
    express_multiplier: number
    minimum_charge: number
    fuel_surcharge: number
  }
  features: {
    auto_quote_approval: boolean
    payment_processing: boolean
    gps_tracking: boolean
    insurance_verification: boolean
    carrier_ratings: boolean
    customer_portal: boolean
  }
  security: {
    require_2fa: boolean
    password_expiry_days: number
    session_timeout_minutes: number
    max_login_attempts: number
    ip_whitelist_enabled: boolean
  }
  integrations: {
    google_maps_api_key: string
    stripe_public_key: string
    twilio_account_sid: string
    email_provider: string
    backup_provider: string
  }
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SystemSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [activeTab, setActiveTab] = useState("general")
  const [showApiKeys, setShowApiKeys] = useState(false)

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }
      
      // Mock data for now - replace with actual API call
      const mockSettings: SystemSettings = {
        company: {
          name: "Central Fleet Management",
          email: "admin@centralfleet.com",
          phone: "(555) 123-4567",
          address: "123 Business Ave",
          city: "Chicago",
          state: "IL",
          zip: "60601",
          tax_id: "12-3456789",
          website: "https://centralfleet.com"
        },
        notifications: {
          email_enabled: true,
          sms_enabled: true,
          push_enabled: false,
          quote_notifications: true,
          order_notifications: true,
          payment_notifications: true
        },
        pricing: {
          base_rate_per_mile: 1.50,
          luxury_multiplier: 1.8,
          oversized_multiplier: 2.2,
          enclosed_multiplier: 1.6,
          express_multiplier: 1.4,
          minimum_charge: 500,
          fuel_surcharge: 0.15
        },
        features: {
          auto_quote_approval: false,
          payment_processing: true,
          gps_tracking: true,
          insurance_verification: true,
          carrier_ratings: true,
          customer_portal: true
        },
        security: {
          require_2fa: true,
          password_expiry_days: 90,
          session_timeout_minutes: 60,
          max_login_attempts: 5,
          ip_whitelist_enabled: false
        },
        integrations: {
          google_maps_api_key: "AIza***********************************",
          stripe_public_key: "pk_test_***************************",
          twilio_account_sid: "AC***************************",
          email_provider: "sendgrid",
          backup_provider: "aws_s3"
        }
      }
      
      setSettings(mockSettings)
    } catch (error) {
      console.error('Failed to load settings:', error)
    } finally {
      if (isRefresh) {
        setRefreshing(false)
      } else {
        setLoading(false)
      }
    }
  }

  const saveSettings = async () => {
    if (!settings) return

    try {
      setSaving(true)
      // Mock save - replace with actual API call
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      // Show success message
      alert('Settings saved successfully!')
    } catch (error) {
      console.error('Failed to save settings:', error)
      alert('Failed to save settings. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const updateSetting = (section: keyof SystemSettings, field: string, value: any) => {
    if (!settings) return
    
    setSettings({
      ...settings,
      [section]: {
        ...settings[section],
        [field]: value
      }
    })
  }

  const maskApiKey = (key: string) => {
    if (showApiKeys) return key
    if (key.length <= 8) return '*'.repeat(key.length)
    return key.substring(0, 4) + '*'.repeat(key.length - 8) + key.substring(key.length - 4)
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
            <div className="space-y-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-32 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">System Settings</h1>
            <p className="text-gray-600 mt-1">Configure system preferences and business settings</p>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button variant="outline" onClick={() => loadSettings(true)} disabled={refreshing}>
              {refreshing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Refreshing...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </>
              )}
            </Button>
            <Button onClick={saveSettings} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>

        {settings && (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="general">General</TabsTrigger>
              <TabsTrigger value="notifications">Notifications</TabsTrigger>
              <TabsTrigger value="pricing">Pricing</TabsTrigger>
              <TabsTrigger value="features">Features</TabsTrigger>
              <TabsTrigger value="security">Security</TabsTrigger>
              <TabsTrigger value="integrations">Integrations</TabsTrigger>
            </TabsList>

            {/* General Settings */}
            <TabsContent value="general" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Globe className="h-5 w-5" />
                    <span>Company Information</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="companyName">Company Name</Label>
                      <Input
                        id="companyName"
                        value={settings.company.name}
                        onChange={(e) => updateSetting('company', 'name', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="companyEmail">Company Email</Label>
                      <Input
                        id="companyEmail"
                        type="email"
                        value={settings.company.email}
                        onChange={(e) => updateSetting('company', 'email', e.target.value)}
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="companyPhone">Phone Number</Label>
                      <Input
                        id="companyPhone"
                        value={settings.company.phone}
                        onChange={(e) => updateSetting('company', 'phone', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="website">Website</Label>
                      <Input
                        id="website"
                        value={settings.company.website}
                        onChange={(e) => updateSetting('company', 'website', e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="address">Address</Label>
                    <Input
                      id="address"
                      value={settings.company.address}
                      onChange={(e) => updateSetting('company', 'address', e.target.value)}
                    />
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="city">City</Label>
                      <Input
                        id="city"
                        value={settings.company.city}
                        onChange={(e) => updateSetting('company', 'city', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="state">State</Label>
                      <Input
                        id="state"
                        value={settings.company.state}
                        onChange={(e) => updateSetting('company', 'state', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="zip">ZIP Code</Label>
                      <Input
                        id="zip"
                        value={settings.company.zip}
                        onChange={(e) => updateSetting('company', 'zip', e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="taxId">Tax ID</Label>
                    <Input
                      id="taxId"
                      value={settings.company.tax_id}
                      onChange={(e) => updateSetting('company', 'tax_id', e.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Notifications Settings */}
            <TabsContent value="notifications" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Bell className="h-5 w-5" />
                    <span>Notification Preferences</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Communication Channels</h3>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Mail className="h-5 w-5 text-gray-400" />
                        <div>
                          <p className="font-medium">Email Notifications</p>
                          <p className="text-sm text-gray-500">Send notifications via email</p>
                        </div>
                      </div>
                      <Switch
                        checked={settings.notifications.email_enabled}
                        onCheckedChange={(checked) => updateSetting('notifications', 'email_enabled', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="h-5 w-5 text-gray-400">📱</span>
                        <div>
                          <p className="font-medium">SMS Notifications</p>
                          <p className="text-sm text-gray-500">Send notifications via SMS</p>
                        </div>
                      </div>
                      <Switch
                        checked={settings.notifications.sms_enabled}
                        onCheckedChange={(checked) => updateSetting('notifications', 'sms_enabled', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Bell className="h-5 w-5 text-gray-400" />
                        <div>
                          <p className="font-medium">Push Notifications</p>
                          <p className="text-sm text-gray-500">Send browser push notifications</p>
                        </div>
                      </div>
                      <Switch
                        checked={settings.notifications.push_enabled}
                        onCheckedChange={(checked) => updateSetting('notifications', 'push_enabled', checked)}
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Event Notifications</h3>
                    
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span>New Quote Requests</span>
                        <Switch
                          checked={settings.notifications.quote_notifications}
                          onCheckedChange={(checked) => updateSetting('notifications', 'quote_notifications', checked)}
                        />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span>Order Updates</span>
                        <Switch
                          checked={settings.notifications.order_notifications}
                          onCheckedChange={(checked) => updateSetting('notifications', 'order_notifications', checked)}
                        />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span>Payment Notifications</span>
                        <Switch
                          checked={settings.notifications.payment_notifications}
                          onCheckedChange={(checked) => updateSetting('notifications', 'payment_notifications', checked)}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Pricing Settings */}
            <TabsContent value="pricing" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <DollarSign className="h-5 w-5" />
                    <span>Pricing Configuration</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="baseRate">Base Rate per Mile ($)</Label>
                      <Input
                        id="baseRate"
                        type="number"
                        step="0.01"
                        value={settings.pricing.base_rate_per_mile}
                        onChange={(e) => updateSetting('pricing', 'base_rate_per_mile', parseFloat(e.target.value))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="minimumCharge">Minimum Charge ($)</Label>
                      <Input
                        id="minimumCharge"
                        type="number"
                        value={settings.pricing.minimum_charge}
                        onChange={(e) => updateSetting('pricing', 'minimum_charge', parseInt(e.target.value))}
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Service Multipliers</h3>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="luxuryMultiplier">Luxury Vehicle (x)</Label>
                        <Input
                          id="luxuryMultiplier"
                          type="number"
                          step="0.1"
                          value={settings.pricing.luxury_multiplier}
                          onChange={(e) => updateSetting('pricing', 'luxury_multiplier', parseFloat(e.target.value))}
                        />
                      </div>
                      <div>
                        <Label htmlFor="oversizedMultiplier">Oversized Vehicle (x)</Label>
                        <Input
                          id="oversizedMultiplier"
                          type="number"
                          step="0.1"
                          value={settings.pricing.oversized_multiplier}
                          onChange={(e) => updateSetting('pricing', 'oversized_multiplier', parseFloat(e.target.value))}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="enclosedMultiplier">Enclosed Transport (x)</Label>
                        <Input
                          id="enclosedMultiplier"
                          type="number"
                          step="0.1"
                          value={settings.pricing.enclosed_multiplier}
                          onChange={(e) => updateSetting('pricing', 'enclosed_multiplier', parseFloat(e.target.value))}
                        />
                      </div>
                      <div>
                        <Label htmlFor="expressMultiplier">Express Delivery (x)</Label>
                        <Input
                          id="expressMultiplier"
                          type="number"
                          step="0.1"
                          value={settings.pricing.express_multiplier}
                          onChange={(e) => updateSetting('pricing', 'express_multiplier', parseFloat(e.target.value))}
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="fuelSurcharge">Fuel Surcharge per Mile ($)</Label>
                      <Input
                        id="fuelSurcharge"
                        type="number"
                        step="0.01"
                        value={settings.pricing.fuel_surcharge}
                        onChange={(e) => updateSetting('pricing', 'fuel_surcharge', parseFloat(e.target.value))}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Features Settings */}
            <TabsContent value="features" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Zap className="h-5 w-5" />
                    <span>System Features</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    {[
                      { key: 'auto_quote_approval', label: 'Auto Quote Approval', desc: 'Automatically approve quotes under certain conditions' },
                      { key: 'payment_processing', label: 'Payment Processing', desc: 'Enable online payment processing' },
                      { key: 'gps_tracking', label: 'GPS Tracking', desc: 'Real-time vehicle tracking' },
                      { key: 'insurance_verification', label: 'Insurance Verification', desc: 'Automatic insurance verification for carriers' },
                      { key: 'carrier_ratings', label: 'Carrier Ratings', desc: 'Customer rating system for carriers' },
                      { key: 'customer_portal', label: 'Customer Portal', desc: 'Self-service portal for customers' }
                    ].map((feature) => (
                      <div key={feature.key} className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <p className="font-medium">{feature.label}</p>
                          <p className="text-sm text-gray-500">{feature.desc}</p>
                        </div>
                        <Switch
                          checked={settings.features[feature.key as keyof typeof settings.features]}
                          onCheckedChange={(checked) => updateSetting('features', feature.key, checked)}
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security Settings */}
            <TabsContent value="security" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Shield className="h-5 w-5" />
                    <span>Security Configuration</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Require Two-Factor Authentication</p>
                        <p className="text-sm text-gray-500">Require 2FA for all admin users</p>
                      </div>
                      <Switch
                        checked={settings.security.require_2fa}
                        onCheckedChange={(checked) => updateSetting('security', 'require_2fa', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">IP Whitelist</p>
                        <p className="text-sm text-gray-500">Restrict admin access to specific IP addresses</p>
                      </div>
                      <Switch
                        checked={settings.security.ip_whitelist_enabled}
                        onCheckedChange={(checked) => updateSetting('security', 'ip_whitelist_enabled', checked)}
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Access Controls</h3>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="passwordExpiry">Password Expiry (days)</Label>
                        <Input
                          id="passwordExpiry"
                          type="number"
                          value={settings.security.password_expiry_days}
                          onChange={(e) => updateSetting('security', 'password_expiry_days', parseInt(e.target.value))}
                        />
                      </div>
                      <div>
                        <Label htmlFor="sessionTimeout">Session Timeout (minutes)</Label>
                        <Input
                          id="sessionTimeout"
                          type="number"
                          value={settings.security.session_timeout_minutes}
                          onChange={(e) => updateSetting('security', 'session_timeout_minutes', parseInt(e.target.value))}
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="maxLoginAttempts">Max Login Attempts</Label>
                      <Input
                        id="maxLoginAttempts"
                        type="number"
                        value={settings.security.max_login_attempts}
                        onChange={(e) => updateSetting('security', 'max_login_attempts', parseInt(e.target.value))}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Integrations Settings */}
            <TabsContent value="integrations" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Server className="h-5 w-5" />
                    <span>Third-Party Integrations</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold">API Keys & Credentials</h3>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowApiKeys(!showApiKeys)}
                    >
                      {showApiKeys ? <EyeOff className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
                      {showApiKeys ? 'Hide' : 'Show'} Keys
                    </Button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="googleMapsKey">Google Maps API Key</Label>
                      <Input
                        id="googleMapsKey"
                        type={showApiKeys ? "text" : "password"}
                        value={showApiKeys ? settings.integrations.google_maps_api_key : maskApiKey(settings.integrations.google_maps_api_key)}
                        onChange={(e) => updateSetting('integrations', 'google_maps_api_key', e.target.value)}
                      />
                    </div>

                    <div>
                      <Label htmlFor="stripeKey">Stripe Public Key</Label>
                      <Input
                        id="stripeKey"
                        type={showApiKeys ? "text" : "password"}
                        value={showApiKeys ? settings.integrations.stripe_public_key : maskApiKey(settings.integrations.stripe_public_key)}
                        onChange={(e) => updateSetting('integrations', 'stripe_public_key', e.target.value)}
                      />
                    </div>

                    <div>
                      <Label htmlFor="twilioSid">Twilio Account SID</Label>
                      <Input
                        id="twilioSid"
                        type={showApiKeys ? "text" : "password"}
                        value={showApiKeys ? settings.integrations.twilio_account_sid : maskApiKey(settings.integrations.twilio_account_sid)}
                        onChange={(e) => updateSetting('integrations', 'twilio_account_sid', e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="emailProvider">Email Provider</Label>
                        <Select
                          value={settings.integrations.email_provider}
                          onValueChange={(value) => updateSetting('integrations', 'email_provider', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="sendgrid">SendGrid</SelectItem>
                            <SelectItem value="mailgun">Mailgun</SelectItem>
                            <SelectItem value="ses">Amazon SES</SelectItem>
                            <SelectItem value="smtp">Custom SMTP</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="backupProvider">Backup Provider</Label>
                        <Select
                          value={settings.integrations.backup_provider}
                          onValueChange={(value) => updateSetting('integrations', 'backup_provider', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="aws_s3">Amazon S3</SelectItem>
                            <SelectItem value="google_cloud">Google Cloud Storage</SelectItem>
                            <SelectItem value="azure">Azure Blob Storage</SelectItem>
                            <SelectItem value="dropbox">Dropbox</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AdminLayout>
  )
}