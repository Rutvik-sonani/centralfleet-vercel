import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/contexts/auth-context'
import EnhancedAdminLayout from '@/components/layout/enhanced-admin-layout'

// Mock Next.js hooks
jest.mock('next/navigation', () => ({
  usePathname: jest.fn(),
}))

// Mock auth context
jest.mock('@/contexts/auth-context', () => ({
  useAuth: jest.fn(),
}))

// Mock ResizeObserver
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}))

// Mock window.confirm
global.confirm = jest.fn()

const mockUser = {
  id: 'user-001',
  email: 'admin@centralfleet.com',
  firstName: 'John',
  lastName: 'Admin',
  company: 'Central Fleet',
  role: 'admin' as const,
}

const mockAuthContext = {
  user: mockUser,
  isLoading: false,
  isAuthenticated: true,
  login: jest.fn(),
  logout: jest.fn(),
  updateUser: jest.fn(),
  refreshUser: jest.fn(),
}

describe('EnhancedAdminLayout', () => {
  const defaultProps = {
    children: <div data-testid="test-content">Test Content</div>,
    currentPage: 'dashboard',
  }

  beforeEach(() => {
    jest.clearAllMocks()
    ;(useAuth as jest.Mock).mockReturnValue(mockAuthContext)
    ;(usePathname as jest.Mock).mockReturnValue('/admin')
    
    // Mock window.innerWidth for responsive tests
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1024,
    })
  })

  describe('Rendering', () => {
    it('should render the layout with all core elements', () => {
      render(<EnhancedAdminLayout {...defaultProps} />)

      expect(screen.getByText('Central Fleet')).toBeInTheDocument()
      expect(screen.getByText('Admin Portal')).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/search orders, quotes/i)).toBeInTheDocument()
      expect(screen.getByTestId('test-content')).toBeInTheDocument()
    })

    it('should render navigation items with correct counts', () => {
      render(<EnhancedAdminLayout {...defaultProps} />)

      expect(screen.getByText('Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Orders')).toBeInTheDocument()
      expect(screen.getByText('24')).toBeInTheDocument() // Orders count
      expect(screen.getByText('Quotes')).toBeInTheDocument()
      expect(screen.getByText('12')).toBeInTheDocument() // Quotes count
      expect(screen.getByText('Carriers')).toBeInTheDocument()
      expect(screen.getByText('156')).toBeInTheDocument() // Carriers count
    })

    it('should render user information correctly', () => {
      render(<EnhancedAdminLayout {...defaultProps} />)

      expect(screen.getByText('John Admin')).toBeInTheDocument()
      expect(screen.getByText('Operations Manager')).toBeInTheDocument()
      expect(screen.getByText('JA')).toBeInTheDocument() // User initials
    })

    it('should render support contact information', () => {
      render(<EnhancedAdminLayout {...defaultProps} />)

      expect(screen.getByText('24/7 Support')).toBeInTheDocument()
      expect(screen.getByText('(514) 556-3597')).toBeInTheDocument()
    })
  })

  describe('Sidebar Functionality', () => {
    it('should toggle desktop sidebar when collapse button is clicked', async () => {
      const user = userEvent.setup()
      render(<EnhancedAdminLayout {...defaultProps} />)

      const collapseButton = screen.getByTitle(/collapse sidebar/i)
      await user.click(collapseButton)

      // Should show expand button after collapse
      expect(screen.getByTitle(/expand sidebar/i)).toBeInTheDocument()
    })

    it('should show tooltips when sidebar is collapsed', async () => {
      const user = userEvent.setup()
      render(<EnhancedAdminLayout {...defaultProps} />)

      // Collapse sidebar first
      const collapseButton = screen.getByTitle(/collapse sidebar/i)
      await user.click(collapseButton)

      // Hover over navigation item should show tooltip
      const dashboardItem = screen.getByRole('link', { name: /dashboard/i })
      await user.hover(dashboardItem)

      await waitFor(() => {
        expect(screen.getByText('Dashboard')).toBeInTheDocument()
      })
    })

    it('should handle mobile sidebar toggle', async () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      })

      const user = userEvent.setup()
      render(<EnhancedAdminLayout {...defaultProps} />)

      const mobileMenuButton = screen.getByRole('button', { name: /menu/i })
      await user.click(mobileMenuButton)

      // Mobile sidebar should be visible
      expect(screen.getByRole('link', { name: /dashboard/i })).toBeInTheDocument()
    })
  })

  describe('Search Functionality', () => {
    it('should handle search input changes', async () => {
      const user = userEvent.setup()
      render(<EnhancedAdminLayout {...defaultProps} />)

      const searchInput = screen.getByPlaceholderText(/search orders, quotes/i)
      await user.type(searchInput, 'test query')

      expect(searchInput).toHaveValue('test query')
    })

    it('should clear search when X button is clicked', async () => {
      const user = userEvent.setup()
      render(<EnhancedAdminLayout {...defaultProps} />)

      const searchInput = screen.getByPlaceholderText(/search orders, quotes/i)
      await user.type(searchInput, 'test query')

      const clearButton = screen.getByRole('button', { name: /clear/i })
      await user.click(clearButton)

      expect(searchInput).toHaveValue('')
    })

    it('should focus search input and change background', async () => {
      const user = userEvent.setup()
      render(<EnhancedAdminLayout {...defaultProps} />)

      const searchInput = screen.getByPlaceholderText(/search orders, quotes/i)
      await user.click(searchInput)

      expect(searchInput).toHaveFocus()
      expect(searchInput).toHaveClass('bg-white')
    })
  })

  describe('User Menu', () => {
    it('should toggle user menu when clicked', async () => {
      const user = userEvent.setup()
      render(<EnhancedAdminLayout {...defaultProps} />)

      const userMenuButton = screen.getByRole('button', { name: /john admin/i })
      await user.click(userMenuButton)

      expect(screen.getByText('Profile Settings')).toBeInTheDocument()
      expect(screen.getByText('Sign Out')).toBeInTheDocument()
    })

    it('should close user menu when clicking outside', async () => {
      const user = userEvent.setup()
      render(<EnhancedAdminLayout {...defaultProps} />)

      // Open user menu
      const userMenuButton = screen.getByRole('button', { name: /john admin/i })
      await user.click(userMenuButton)

      expect(screen.getByText('Profile Settings')).toBeInTheDocument()

      // Click outside
      await user.click(document.body)

      await waitFor(() => {
        expect(screen.queryByText('Profile Settings')).not.toBeInTheDocument()
      })
    })

    it('should handle logout with confirmation', async () => {
      const user = userEvent.setup()
      ;(global.confirm as jest.Mock).mockReturnValue(true)

      render(<EnhancedAdminLayout {...defaultProps} />)

      // Open user menu
      const userMenuButton = screen.getByRole('button', { name: /john admin/i })
      await user.click(userMenuButton)

      // Click logout
      const logoutButton = screen.getByText('Sign Out')
      await user.click(logoutButton)

      expect(global.confirm).toHaveBeenCalledWith('Are you sure you want to log out?')
      expect(mockAuthContext.logout).toHaveBeenCalled()
    })

    it('should not logout when confirmation is cancelled', async () => {
      const user = userEvent.setup()
      ;(global.confirm as jest.Mock).mockReturnValue(false)

      render(<EnhancedAdminLayout {...defaultProps} />)

      // Open user menu
      const userMenuButton = screen.getByRole('button', { name: /john admin/i })
      await user.click(userMenuButton)

      // Click logout
      const logoutButton = screen.getByText('Sign Out')
      await user.click(logoutButton)

      expect(global.confirm).toHaveBeenCalledWith('Are you sure you want to log out?')
      expect(mockAuthContext.logout).not.toHaveBeenCalled()
    })
  })

  describe('Navigation State', () => {
    it('should highlight active navigation item', () => {
      ;(usePathname as jest.Mock).mockReturnValue('/admin/orders')
      render(<EnhancedAdminLayout {...defaultProps} currentPage="orders" />)

      const ordersLink = screen.getByRole('link', { name: /orders/i })
      expect(ordersLink).toHaveClass('bg-blue-50', 'text-blue-700')
    })

    it('should handle navigation item clicks', async () => {
      const user = userEvent.setup()
      render(<EnhancedAdminLayout {...defaultProps} />)

      const ordersLink = screen.getByRole('link', { name: /orders/i })
      expect(ordersLink).toHaveAttribute('href', '/admin/orders')
    })
  })

  describe('Responsive Behavior', () => {
    it('should handle window resize events', () => {
      render(<EnhancedAdminLayout {...defaultProps} />)

      // Simulate window resize
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      })

      fireEvent(window, new Event('resize'))

      // Should still render correctly
      expect(screen.getByText('Central Fleet')).toBeInTheDocument()
    })

    it('should show mobile menu button on small screens', () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 640,
      })

      render(<EnhancedAdminLayout {...defaultProps} />)

      expect(screen.getByRole('button', { name: /menu/i })).toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('should have proper ARIA labels and roles', () => {
      render(<EnhancedAdminLayout {...defaultProps} />)

      expect(screen.getByRole('banner')).toBeInTheDocument() // Header
      expect(screen.getByRole('navigation')).toBeInTheDocument() // Nav
      expect(screen.getByRole('main')).toBeInTheDocument() // Main content
    })

    it('should support keyboard navigation', async () => {
      const user = userEvent.setup()
      render(<EnhancedAdminLayout {...defaultProps} />)

      const searchInput = screen.getByPlaceholderText(/search orders, quotes/i)
      
      // Tab navigation should work
      await user.tab()
      expect(searchInput).toHaveFocus()
    })

    it('should have proper focus management for modals', async () => {
      const user = userEvent.setup()
      render(<EnhancedAdminLayout {...defaultProps} />)

      const userMenuButton = screen.getByRole('button', { name: /john admin/i })
      await user.click(userMenuButton)

      // Focus should be managed properly in dropdown
      const profileLink = screen.getByRole('link', { name: /profile settings/i })
      expect(profileLink).toBeInTheDocument()
    })
  })

  describe('Error Handling', () => {
    it('should handle missing user data gracefully', () => {
      const authContextWithoutUser = {
        ...mockAuthContext,
        user: null,
      }
      ;(useAuth as jest.Mock).mockReturnValue(authContextWithoutUser)

      render(<EnhancedAdminLayout {...defaultProps} />)

      expect(screen.getByText('Admin User')).toBeInTheDocument()
      expect(screen.getByText('AU')).toBeInTheDocument() // Default initials
    })

    it('should handle missing navigation counts gracefully', () => {
      render(<EnhancedAdminLayout {...defaultProps} />)

      // Analytics item has no count, should still render
      expect(screen.getByText('Analytics')).toBeInTheDocument()
    })
  })

  describe('Performance', () => {
    it('should not re-render unnecessarily', () => {
      const { rerender } = render(<EnhancedAdminLayout {...defaultProps} />)

      const initialRender = screen.getByText('Central Fleet')
      expect(initialRender).toBeInTheDocument()

      // Re-render with same props
      rerender(<EnhancedAdminLayout {...defaultProps} />)

      // Component should still be there (testing for stability)
      expect(screen.getByText('Central Fleet')).toBeInTheDocument()
    })
  })
})

// Integration tests
describe('EnhancedAdminLayout Integration', () => {
  it('should integrate with auth context properly', () => {
    const customUser = {
      ...mockUser,
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane@centralfleet.com',
    }

    ;(useAuth as jest.Mock).mockReturnValue({
      ...mockAuthContext,
      user: customUser,
    })

    render(<EnhancedAdminLayout {...defaultProps} />)

    expect(screen.getByText('Jane Smith')).toBeInTheDocument()
    expect(screen.getByText('jane@centralfleet.com')).toBeInTheDocument()
    expect(screen.getByText('JS')).toBeInTheDocument()
  })

  it('should handle route changes properly', () => {
    ;(usePathname as jest.Mock).mockReturnValue('/admin/quotes')

    render(<EnhancedAdminLayout {...defaultProps} currentPage="quotes" />)

    const quotesLink = screen.getByRole('link', { name: /quotes/i })
    expect(quotesLink).toHaveClass('bg-blue-50', 'text-blue-700')
  })
})