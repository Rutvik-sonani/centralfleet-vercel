import React from 'react'
import { screen, waitFor } from '@testing-library/react'
import { render, userEvent, mockUser, mockWindowResize } from '../utils/test-utils'
import EnhancedAdminLayout from '@/components/layout/enhanced-admin-layout'
import { useAuth } from '@/contexts/auth-context'
import { usePathname } from 'next/navigation'

// Mock the hooks
jest.mock('@/contexts/auth-context')
jest.mock('next/navigation')

const mockAuthContext = {
  user: mockUser,
  isLoading: false,
  isAuthenticated: true,
  login: jest.fn(),
  logout: jest.fn(),
  updateUser: jest.fn(),
  refreshUser: jest.fn(),
}

describe('Admin Panel Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(useAuth as jest.Mock).mockReturnValue(mockAuthContext)
    ;(usePathname as jest.Mock).mockReturnValue('/admin')
    global.confirm = jest.fn()
  })

  describe('Full User Workflow', () => {
    it('should handle complete admin workflow: login, navigate, search, logout', async () => {
      const user = userEvent.setup()
      
      const TestApp = () => (
        <EnhancedAdminLayout currentPage="dashboard">
          <div data-testid="dashboard-content">Dashboard Content</div>
        </EnhancedAdminLayout>
      )

      render(<TestApp />)

      // 1. Verify initial state
      expect(screen.getByText('Central Fleet')).toBeInTheDocument()
      expect(screen.getByText('John Admin')).toBeInTheDocument()
      expect(screen.getByTestId('dashboard-content')).toBeInTheDocument()

      // 2. Test search functionality
      const searchInput = screen.getByPlaceholderText(/search orders, quotes/i)
      await user.type(searchInput, 'urgent orders')
      expect(searchInput).toHaveValue('urgent orders')

      // 3. Test navigation
      const ordersLink = screen.getByRole('link', { name: /orders/i })
      expect(ordersLink).toHaveAttribute('href', '/admin/orders')

      // 4. Test sidebar collapse/expand
      const collapseButton = screen.getByTitle(/collapse sidebar/i)
      await user.click(collapseButton)
      
      // Should show expand button
      await waitFor(() => {
        expect(screen.getByTitle(/expand sidebar/i)).toBeInTheDocument()
      })

      // 5. Test user menu and logout
      ;(global.confirm as jest.Mock).mockReturnValue(true)
      
      const userMenuButton = screen.getByRole('button', { name: /john admin/i })
      await user.click(userMenuButton)
      
      const logoutButton = screen.getByText('Sign Out')
      await user.click(logoutButton)
      
      expect(global.confirm).toHaveBeenCalledWith('Are you sure you want to log out?')
      expect(mockAuthContext.logout).toHaveBeenCalled()
    })

    it('should handle mobile responsive workflow', async () => {
      const user = userEvent.setup()
      
      // Set mobile viewport
      mockWindowResize(375, 667)

      const TestApp = () => (
        <EnhancedAdminLayout currentPage="orders">
          <div data-testid="mobile-content">Mobile Content</div>
        </EnhancedAdminLayout>
      )

      render(<TestApp />)

      // 1. Mobile menu should be hidden initially
      expect(screen.queryByText('Dashboard')).not.toBeInTheDocument()

      // 2. Open mobile menu
      const mobileMenuButton = screen.getByRole('button', { name: /menu/i })
      await user.click(mobileMenuButton)

      // 3. Mobile navigation should be visible
      await waitFor(() => {
        expect(screen.getByText('Dashboard')).toBeInTheDocument()
        expect(screen.getByText('Orders')).toBeInTheDocument()
      })

      // 4. Click navigation item should close mobile menu
      const dashboardLink = screen.getByRole('link', { name: /dashboard/i })
      await user.click(dashboardLink)

      // Menu should close (this is handled by navigation)
      expect(dashboardLink).toHaveAttribute('href', '/admin')
    })
  })

  describe('State Management Integration', () => {
    it('should persist sidebar state across interactions', async () => {
      const user = userEvent.setup()
      
      render(
        <EnhancedAdminLayout currentPage="dashboard">
          <div>Content</div>
        </EnhancedAdminLayout>
      )

      // Collapse sidebar
      const collapseButton = screen.getByTitle(/collapse sidebar/i)
      await user.click(collapseButton)

      // Should show collapsed state
      expect(screen.getByTitle(/expand sidebar/i)).toBeInTheDocument()

      // Open user menu while sidebar is collapsed
      const userMenuButton = screen.getByRole('button', { name: /john admin/i })
      await user.click(userMenuButton)

      expect(screen.getByText('Profile Settings')).toBeInTheDocument()

      // Sidebar should still be collapsed
      expect(screen.getByTitle(/expand sidebar/i)).toBeInTheDocument()
    })

    it('should handle search state persistence', async () => {
      const user = userEvent.setup()
      
      render(
        <EnhancedAdminLayout currentPage="dashboard">
          <div>Content</div>
        </EnhancedAdminLayout>
      )

      const searchInput = screen.getByPlaceholderText(/search orders, quotes/i)
      
      // Type search query
      await user.type(searchInput, 'test search')
      expect(searchInput).toHaveValue('test search')

      // Focus and blur should maintain value
      await user.click(document.body)
      await user.click(searchInput)
      
      expect(searchInput).toHaveValue('test search')

      // Clear search
      const clearButton = screen.getByRole('button', { name: /clear/i })
      await user.click(clearButton)
      
      expect(searchInput).toHaveValue('')
    })
  })

  describe('Error Handling Integration', () => {
    it('should gracefully handle authentication errors', () => {
      const errorAuthContext = {
        ...mockAuthContext,
        user: null,
        isAuthenticated: false,
        isLoading: false,
      }
      
      ;(useAuth as jest.Mock).mockReturnValue(errorAuthContext)

      render(
        <EnhancedAdminLayout currentPage="dashboard">
          <div>Content</div>
        </EnhancedAdminLayout>
      )

      // Should still render with fallback data
      expect(screen.getByText('Central Fleet')).toBeInTheDocument()
      expect(screen.getByText('Admin User')).toBeInTheDocument()
      expect(screen.getByText('AU')).toBeInTheDocument() // Default initials
    })

    it('should handle network errors gracefully', async () => {
      const user = userEvent.setup()
      
      // Mock logout to throw error
      const errorLogout = jest.fn().mockRejectedValue(new Error('Network error'))
      ;(useAuth as jest.Mock).mockReturnValue({
        ...mockAuthContext,
        logout: errorLogout,
      })

      render(
        <EnhancedAdminLayout currentPage="dashboard">
          <div>Content</div>
        </EnhancedAdminLayout>
      )

      ;(global.confirm as jest.Mock).mockReturnValue(true)

      const userMenuButton = screen.getByRole('button', { name: /john admin/i })
      await user.click(userMenuButton)
      
      const logoutButton = screen.getByText('Sign Out')
      await user.click(logoutButton)

      // Should still attempt logout despite error
      expect(errorLogout).toHaveBeenCalled()
    })
  })

  describe('Performance Integration', () => {
    it('should handle rapid state changes efficiently', async () => {
      const user = userEvent.setup()
      
      render(
        <EnhancedAdminLayout currentPage="dashboard">
          <div>Content</div>
        </EnhancedAdminLayout>
      )

      const collapseButton = screen.getByTitle(/collapse sidebar/i)
      
      // Rapidly toggle sidebar multiple times
      for (let i = 0; i < 5; i++) {
        await user.click(collapseButton)
        await waitFor(() => {
          const expandButton = screen.queryByTitle(/expand sidebar/i)
          const collapseButton = screen.queryByTitle(/collapse sidebar/i)
          expect(expandButton || collapseButton).toBeInTheDocument()
        })
      }

      // Should end in stable state
      expect(screen.getByTitle(/expand sidebar/i)).toBeInTheDocument()
    })

    it('should handle concurrent user interactions', async () => {
      const user = userEvent.setup()
      
      render(
        <EnhancedAdminLayout currentPage="dashboard">
          <div>Content</div>
        </EnhancedAdminLayout>
      )

      // Simultaneously interact with multiple elements
      const searchInput = screen.getByPlaceholderText(/search orders, quotes/i)
      const userMenuButton = screen.getByRole('button', { name: /john admin/i })
      
      // Start typing in search
      const searchPromise = user.type(searchInput, 'concurrent test')
      
      // Open user menu at the same time
      const menuPromise = user.click(userMenuButton)
      
      await Promise.all([searchPromise, menuPromise])

      // Both actions should complete successfully
      expect(searchInput).toHaveValue('concurrent test')
      expect(screen.getByText('Profile Settings')).toBeInTheDocument()
    })
  })

  describe('Accessibility Integration', () => {
    it('should maintain accessibility during state changes', async () => {
      const user = userEvent.setup()
      
      render(
        <EnhancedAdminLayout currentPage="dashboard">
          <div>Content</div>
        </EnhancedAdminLayout>
      )

      // Check initial accessibility
      expect(screen.getByRole('banner')).toBeInTheDocument() // Header
      expect(screen.getByRole('navigation')).toBeInTheDocument() // Nav
      expect(screen.getByRole('main')).toBeInTheDocument() // Main

      // Collapse sidebar and check accessibility is maintained
      const collapseButton = screen.getByTitle(/collapse sidebar/i)
      await user.click(collapseButton)

      // Accessibility roles should still be present
      expect(screen.getByRole('banner')).toBeInTheDocument()
      expect(screen.getByRole('navigation')).toBeInTheDocument()
      expect(screen.getByRole('main')).toBeInTheDocument()

      // Focus management should work
      const expandButton = screen.getByTitle(/expand sidebar/i)
      expandButton.focus()
      expect(expandButton).toHaveFocus()
    })

    it('should support keyboard navigation throughout the interface', async () => {
      const user = userEvent.setup()
      
      render(
        <EnhancedAdminLayout currentPage="dashboard">
          <div>Content</div>
        </EnhancedAdminLayout>
      )

      // Tab through interface elements
      await user.tab() // Should focus search
      expect(screen.getByPlaceholderText(/search orders, quotes/i)).toHaveFocus()

      await user.tab() // Should focus notifications
      expect(screen.getByRole('button', { name: /bell/i })).toHaveFocus()

      await user.tab() // Should focus user menu
      expect(screen.getByRole('button', { name: /john admin/i })).toHaveFocus()

      // Enter should open user menu
      await user.keyboard('{Enter}')
      expect(screen.getByText('Profile Settings')).toBeInTheDocument()
    })
  })

  describe('Data Integration', () => {
    it('should properly integrate with auth context updates', async () => {
      const { rerender } = render(
        <EnhancedAdminLayout currentPage="dashboard">
          <div>Content</div>
        </EnhancedAdminLayout>
      )

      // Initial user data
      expect(screen.getByText('John Admin')).toBeInTheDocument()

      // Update user data
      const updatedUser = {
        ...mockUser,
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane@centralfleet.com',
      }

      ;(useAuth as jest.Mock).mockReturnValue({
        ...mockAuthContext,
        user: updatedUser,
      })

      rerender(
        <EnhancedAdminLayout currentPage="dashboard">
          <div>Content</div>
        </EnhancedAdminLayout>
      )

      // Should show updated user data
      expect(screen.getByText('Jane Smith')).toBeInTheDocument()
      expect(screen.getByText('JS')).toBeInTheDocument() // Updated initials
    })

    it('should handle navigation count updates', () => {
      render(
        <EnhancedAdminLayout currentPage="orders">
          <div>Content</div>
        </EnhancedAdminLayout>
      )

      // Should show navigation counts
      expect(screen.getByText('24')).toBeInTheDocument() // Orders count
      expect(screen.getByText('12')).toBeInTheDocument() // Quotes count
      expect(screen.getByText('156')).toBeInTheDocument() // Carriers count
      expect(screen.getByText('89')).toBeInTheDocument() // Customers count
      expect(screen.getByText('8')).toBeInTheDocument() // Finance count
    })
  })
})