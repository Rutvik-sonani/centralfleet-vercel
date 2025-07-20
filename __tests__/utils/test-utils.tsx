import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { AuthProvider } from '@/contexts/auth-context'

// Mock user data for testing
export const mockUser = {
  id: 'user-001',
  email: 'admin@centralfleet.com',
  firstName: 'John',
  lastName: 'Admin',
  company: 'Central Fleet',
  role: 'admin' as const,
}

export const mockAuthContext = {
  user: mockUser,
  isLoading: false,
  isAuthenticated: true,
  login: jest.fn(),
  logout: jest.fn(),
  updateUser: jest.fn(),
  refreshUser: jest.fn(),
}

// Custom render function with providers
interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  authContext?: Partial<typeof mockAuthContext>
}

const AllTheProviders = ({ 
  children, 
  authContext 
}: { 
  children: React.ReactNode
  authContext?: Partial<typeof mockAuthContext>
}) => {
  // Mock the auth context provider
  const mockAuthProvider = React.createContext({
    ...mockAuthContext,
    ...authContext,
  })

  return (
    <mockAuthProvider.Provider value={{ ...mockAuthContext, ...authContext }}>
      {children}
    </mockAuthProvider.Provider>
  )
}

const customRender = (
  ui: ReactElement,
  options?: CustomRenderOptions
) => {
  const { authContext, ...renderOptions } = options || {}
  
  return render(ui, {
    wrapper: ({ children }) => (
      <AllTheProviders authContext={authContext}>
        {children}
      </AllTheProviders>
    ),
    ...renderOptions,
  })
}

// Mock navigation items for testing
export const mockNavigationItems = [
  {
    name: "Dashboard",
    href: "/admin",
    icon: "LayoutDashboard",
    id: "dashboard",
    description: "Overview & Analytics"
  },
  {
    name: "Orders",
    href: "/admin/orders",
    icon: "Package",
    id: "orders",
    count: 24,
    description: "Track all orders"
  },
  {
    name: "Quotes",
    href: "/admin/quotes",
    icon: "FileText",
    id: "quotes",
    count: 12,
    description: "Manage all quotes"
  },
]

// Helper functions for common test scenarios
export const createMockEvent = (type: string, properties = {}) => {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.assign(event, properties)
  return event
}

export const mockWindowResize = (width: number, height: number = 768) => {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: width,
  })
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: height,
  })
  window.dispatchEvent(new Event('resize'))
}

// Mock fetch responses
export const mockFetchResponse = (data: any, ok = true, status = 200) => {
  return Promise.resolve({
    ok,
    status,
    json: () => Promise.resolve(data),
    text: () => Promise.resolve(JSON.stringify(data)),
  } as Response)
}

// Wait for async operations
export const waitForAsync = (ms = 0) => {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// Custom matchers for better assertions
export const customMatchers = {
  toHaveActiveNavigation: (received: HTMLElement, expectedPath: string) => {
    const hasActiveClasses = received.classList.contains('bg-blue-50') && 
                            received.classList.contains('text-blue-700')
    const hasCorrectHref = received.getAttribute('href') === expectedPath
    
    return {
      pass: hasActiveClasses && hasCorrectHref,
      message: () => hasActiveClasses && hasCorrectHref
        ? `Expected element not to have active navigation for ${expectedPath}`
        : `Expected element to have active navigation for ${expectedPath}`
    }
  },
  
  toBeCollapsed: (received: HTMLElement) => {
    const isCollapsed = received.classList.contains('lg:w-20')
    
    return {
      pass: isCollapsed,
      message: () => isCollapsed
        ? 'Expected sidebar not to be collapsed'
        : 'Expected sidebar to be collapsed'
    }
  },
  
  toBeExpanded: (received: HTMLElement) => {
    const isExpanded = received.classList.contains('lg:w-72')
    
    return {
      pass: isExpanded,
      message: () => isExpanded
        ? 'Expected sidebar not to be expanded'
        : 'Expected sidebar to be expanded'
    }
  }
}

// Performance testing utilities
export const measureRenderTime = async (renderFn: () => void) => {
  const start = performance.now()
  renderFn()
  await waitForAsync(0) // Wait for render to complete
  const end = performance.now()
  return end - start
}

// Accessibility testing helpers
export const checkAccessibility = async (container: HTMLElement) => {
  // Check for basic accessibility attributes
  const checks = {
    hasAriaLabels: container.querySelectorAll('[aria-label]').length > 0,
    hasRoles: container.querySelectorAll('[role]').length > 0,
    hasProperHeadings: container.querySelectorAll('h1, h2, h3, h4, h5, h6').length > 0,
    hasFocusableElements: container.querySelectorAll('button, a, input, select, textarea').length > 0,
  }
  
  return checks
}

// Export everything we need
export * from '@testing-library/react'
export { customRender as render }
export { default as userEvent } from '@testing-library/user-event'