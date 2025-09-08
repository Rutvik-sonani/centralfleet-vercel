"use client"

import React, { useState, useEffect } from 'react'
import { useAuth } from "@/contexts/auth-context"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "@/hooks/use-toast"
import { Users, UserPlus, Shield, Crown, User, Trash2, Edit, Plus } from "lucide-react"
import { Separator } from "@/components/ui/separator"

interface OrganizationUser {
  id: number
  email: string
  firstName: string
  lastName: string
  organizationRole: 'OWNER' | 'ADMIN' | 'MEMBER'
  organizationName: string
  parentUserId: number | null
  isEmailVerified: boolean
  createdAt: string
}

interface OrganizationStats {
  organizationName: string
  totalUsers: number
  totalQuotes: number
  totalOrders: number
  totalInvoices: number
}

export default function OrganizationPage() {
  const { user } = useAuth()
  const [users, setUsers] = useState<OrganizationUser[]>([])
  const [stats, setStats] = useState<OrganizationStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [isAddUserOpen, setIsAddUserOpen] = useState(false)
  const [newUser, setNewUser] = useState({
    email: '',
    firstName: '',
    lastName: '',
    organizationRole: 'MEMBER' as 'ADMIN' | 'MEMBER'
  })

  // Check permissions
  const canManageUsers = user?.organizationRole === 'OWNER' || user?.organizationRole === 'ADMIN'

  // Fetch organization users
  const fetchUsers = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/organization/users', {
        credentials: 'include',
        headers: { 'Cache-Control': 'no-cache' }
      })

      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          setUsers(data.users)
        } else {
          toast({
            title: "Error",
            description: data.error || "Failed to load organization users",
            variant: "destructive"
          })
        }
      } else {
        throw new Error('Failed to fetch users')
      }
    } catch (error) {
      console.error('Error fetching users:', error)
      toast({
        title: "Error",
        description: "Failed to load organization users. Please try again.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  // Fetch organization stats
  const fetchStats = async () => {
    try {
      const response = await fetch('/api/organization/stats', {
        credentials: 'include',
        headers: { 'Cache-Control': 'no-cache' }
      })

      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          setStats(data.stats)
        }
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }

  useEffect(() => {
    if (user && canManageUsers) {
      fetchUsers()
      fetchStats()
    }
  }, [user, canManageUsers])

  // Add new user
  const handleAddUser = async () => {
    try {
      const response = await fetch('/api/organization/users', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newUser)
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "Success",
          description: "User added successfully. They will receive an email with login instructions.",
        })
        setIsAddUserOpen(false)
        setNewUser({ email: '', firstName: '', lastName: '', organizationRole: 'MEMBER' })
        fetchUsers()
        fetchStats()
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to add user",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error('Error adding user:', error)
      toast({
        title: "Error",
        description: "Failed to add user. Please try again.",
        variant: "destructive"
      })
    }
  }

  // Update user role
  const handleUpdateRole = async (userId: number, newRole: 'ADMIN' | 'MEMBER') => {
    try {
      const response = await fetch(`/api/organization/users/${userId}`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ organizationRole: newRole })
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "Success",
          description: "User role updated successfully",
        })
        fetchUsers()
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to update user role",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error('Error updating user role:', error)
      toast({
        title: "Error",
        description: "Failed to update user role. Please try again.",
        variant: "destructive"
      })
    }
  }

  // Delete user
  const handleDeleteUser = async (userId: number) => {
    try {
      const response = await fetch(`/api/organization/users/${userId}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "Success",
          description: "User removed from organization",
        })
        fetchUsers()
        fetchStats()
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to remove user",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error('Error deleting user:', error)
      toast({
        title: "Error",
        description: "Failed to remove user. Please try again.",
        variant: "destructive"
      })
    }
  }

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'OWNER':
        return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200"><Crown className="h-3 w-3 mr-1" />Owner</Badge>
      case 'ADMIN':
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200"><Shield className="h-3 w-3 mr-1" />Admin</Badge>
      case 'MEMBER':
        return <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200"><User className="h-3 w-3 mr-1" />Member</Badge>
      default:
        return <Badge variant="outline">{role}</Badge>
    }
  }

  if (!canManageUsers) {
    return (
      <DashboardLayout currentPage="organization">
        <div className="flex items-center justify-center min-h-64">
          <div className="text-center">
            <Shield className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Access Restricted</h3>
            <p className="text-gray-500">You need OWNER or ADMIN permissions to access organization settings.</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPage="organization">
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Organization Settings</h1>
          <p className="mt-2 text-gray-600">
            Manage your organization users and view organization statistics
          </p>
        </div>

        {/* Organization Stats */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalUsers}</div>
                <p className="text-xs text-muted-foreground">Organization members</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Quotes</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalQuotes}</div>
                <p className="text-xs text-muted-foreground">Total quotes</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Orders</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalOrders}</div>
                <p className="text-xs text-muted-foreground">Total orders</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Invoices</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalInvoices}</div>
                <p className="text-xs text-muted-foreground">Total invoices</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Users Management */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-semibold">Organization Users</CardTitle>
                <CardDescription>
                  Manage users in your organization. Owners and Admins can manage users.
                </CardDescription>
              </div>
              <Dialog open={isAddUserOpen} onOpenChange={setIsAddUserOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add User
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New User</DialogTitle>
                    <DialogDescription>
                      Add a new user to your organization. They will receive an email with login instructions.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="firstName">First Name</Label>
                        <Input
                          id="firstName"
                          value={newUser.firstName}
                          onChange={(e) => setNewUser({ ...newUser, firstName: e.target.value })}
                          placeholder="Enter first name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input
                          id="lastName"
                          value={newUser.lastName}
                          onChange={(e) => setNewUser({ ...newUser, lastName: e.target.value })}
                          placeholder="Enter last name"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={newUser.email}
                        onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                        placeholder="Enter email address"
                      />
                    </div>

                    <div>
                      <Label htmlFor="role">Role</Label>
                      <Select 
                        value={newUser.organizationRole} 
                        onValueChange={(value: 'ADMIN' | 'MEMBER') => setNewUser({ ...newUser, organizationRole: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="MEMBER">Member</SelectItem>
                          <SelectItem value="ADMIN">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsAddUserOpen(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleAddUser}
                      disabled={!newUser.email || !newUser.firstName || !newUser.lastName}
                    >
                      Add User
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-gray-500">Loading users...</div>
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Users Found</h3>
                <p className="text-gray-500">Add your first organization user to get started.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {users.map((orgUser) => (
                  <div key={orgUser.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                        <span className="text-white font-medium text-sm">
                          {orgUser.firstName[0]}{orgUser.lastName[0]}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-sm font-medium text-gray-900">
                          {orgUser.firstName} {orgUser.lastName}
                        </h3>
                        <p className="text-sm text-gray-500">{orgUser.email}</p>
                        <div className="flex items-center space-x-2 mt-1">
                          {getRoleBadge(orgUser.organizationRole)}
                          {!orgUser.isEmailVerified && (
                            <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                              Email Not Verified
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {orgUser.organizationRole !== 'OWNER' && orgUser.id !== user?.id && (
                      <div className="flex items-center space-x-2">
                        <Select 
                          value={orgUser.organizationRole} 
                          onValueChange={(value: 'ADMIN' | 'MEMBER') => handleUpdateRole(orgUser.id, value)}
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="MEMBER">Member</SelectItem>
                            <SelectItem value="ADMIN">Admin</SelectItem>
                          </SelectContent>
                        </Select>

                        {/* <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remove User</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to remove {orgUser.firstName} {orgUser.lastName} from your organization? 
                                This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction 
                                onClick={() => handleDeleteUser(orgUser.id)}
                                className="bg-red-600 hover:bg-red-700"
                              >
                                Remove User
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog> */}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}