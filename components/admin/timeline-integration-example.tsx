/**
 * INTEGRATION EXAMPLE: How to add QuoteTimeline to Admin Quotes Page
 * 
 * This file shows how to integrate the QuoteTimeline component into the existing
 * admin quotes details page with minimal changes to existing code.
 */

import React from 'react'
import QuoteTimelineWrapper from './QuoteTimelineWrapper'
import { useIsMobile } from '@/hooks/use-mobile'

// Example integration points in the admin quotes page:

// 1. Import the wrapper component at the top of page.tsx
// import QuoteTimelineWrapper from '@/components/admin/QuoteTimelineWrapper'

// 2. Add timeline section in the main content area
const TimelineSection = ({ quoteId }: { quoteId: string }) => {
  const isMobile = useIsMobile()
  
  return (
    <div className="space-y-6">
      {/* Timeline Component - Responsive Design */}
      <QuoteTimelineWrapper 
        quoteId={quoteId}
        compact={isMobile}
        autoRefresh={true}
        className="mb-6"
      />
      
      {/* Existing content continues below... */}
    </div>
  )
}

// 3. Alternative: Compact timeline in sidebar or card
const CompactTimelineSidebar = ({ quoteId }: { quoteId: string }) => (
  <div className="lg:w-96 space-y-4">
    <QuoteTimelineWrapper 
      quoteId={quoteId}
      compact={true}
      className="sticky top-4"
    />
    {/* Other sidebar content */}
  </div>
)

// 4. Integration pattern for existing page layout
const AdminQuotePageWithTimeline = ({ quoteId }: { quoteId: string }) => {
  const isMobile = useIsMobile()
  
  return (
    <div className="container mx-auto px-4 py-6">
      {/* Existing header content */}
      
      <div className={`grid gap-6 ${isMobile ? 'grid-cols-1' : 'lg:grid-cols-3'}`}>
        {/* Main content area */}
        <div className="lg:col-span-2 space-y-6">
          {/* Add timeline at the top of main content */}
          <QuoteTimelineWrapper 
            quoteId={quoteId}
            compact={isMobile}
          />
          
          {/* Existing quote details, carrier quotes, etc. */}
        </div>
        
        {/* Sidebar */}
        <div className="space-y-4">
          {!isMobile && (
            <QuoteTimelineWrapper 
              quoteId={quoteId}
              compact={true}
              className="sticky top-4"
            />
          )}
          {/* Other sidebar content */}
        </div>
      </div>
    </div>
  )
}

// 5. Quick integration - just add this line where you want the timeline:
// <QuoteTimelineWrapper quoteId={quoteId} />

export { TimelineSection, CompactTimelineSidebar, AdminQuotePageWithTimeline }