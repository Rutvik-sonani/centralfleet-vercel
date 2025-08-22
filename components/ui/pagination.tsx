"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, MoreHorizontal } from "lucide-react"

export interface PaginationProps {
  currentPage: number
  totalItems: number
  itemsPerPage: number
  onPageChange: (page: number) => void
  itemName?: string // e.g., "orders", "quotes", "invoices"
  loading?: boolean
  className?: string
}

export interface PaginationState {
  currentPage: number
  setCurrentPage: (page: number) => void
  totalPages: number
  startIndex: number
  endIndex: number
  handlePreviousPage: () => void
  handleNextPage: () => void
  handlePageChange: (page: number) => void
}

/**
 * Custom hook for pagination state management
 */
export function usePagination(
  totalItems: number,
  itemsPerPage: number = 10,
  initialPage: number = 1
): PaginationState {
  const [currentPage, setCurrentPage] = React.useState(initialPage)
  
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  
  const handlePageChange = React.useCallback((page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
    }
  }, [totalPages])
  
  const handlePreviousPage = React.useCallback(() => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1)
    }
  }, [currentPage])
  
  const handleNextPage = React.useCallback(() => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1)
    }
  }, [currentPage, totalPages])
  
  // Reset to page 1 when total items change (useful for search/filter)
  React.useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1)
    }
  }, [totalPages, currentPage])
  
  return {
    currentPage,
    setCurrentPage,
    totalPages,
    startIndex,
    endIndex,
    handlePreviousPage,
    handleNextPage,
    handlePageChange,
  }
}

/**
 * Responsive Pagination Component
 * - Mobile: Compact design with minimal buttons
 * - Tablet: Medium design with essential controls
 * - Desktop: Full featured design with all controls
 */
export function Pagination({
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
  itemName = "items",
  loading = false,
  className = "",
}: PaginationProps) {
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  
  // Don't render if there's only one page or no items
  if (totalPages <= 1 || totalItems === 0) {
    return null
  }
  
  // Calculate which page numbers to show based on screen size
  const getPageNumbers = (maxPages: number) => {
    const pages = []
    const actualMaxPages = Math.min(maxPages, totalPages)
    
    for (let i = 0; i < actualMaxPages; i++) {
      let pageNumber: number
      
      if (totalPages <= maxPages) {
        pageNumber = i + 1
      } else if (currentPage <= Math.ceil(maxPages / 2)) {
        pageNumber = i + 1
      } else if (currentPage >= totalPages - Math.floor(maxPages / 2)) {
        pageNumber = totalPages - maxPages + 1 + i
      } else {
        pageNumber = currentPage - Math.floor(maxPages / 2) + i
      }
      
      pages.push(pageNumber)
    }
    
    return pages
  }
  
  // Mobile page numbers (max 3)
  const mobilePageNumbers = getPageNumbers(3)
  // Tablet page numbers (max 5)
  const tabletPageNumbers = getPageNumbers(5)
  // Desktop page numbers (max 7)
  const desktopPageNumbers = getPageNumbers(7)
  
  return (
    <Card className={`card ${className}`}>
      <CardContent className="p-3 sm:p-4">
        {/* Mobile Layout (< 640px) */}
        <div className="block sm:hidden">
          {/* Mobile Results Info */}
          <div className="text-xs text-gray-600 mb-3 text-center">
            Page {currentPage} of {totalPages} ({totalItems} {itemName})
          </div>
          
          {/* Mobile Pagination Controls */}
          <div className="flex items-center justify-center space-x-1">
            {/* Previous Page */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1 || loading}
              className="h-8 px-2"
              title="Previous page"
            >
              <ChevronLeft className="h-3 w-3" />
            </Button>
            
            {/* Mobile Page Numbers (max 3) */}
            <div className="flex items-center space-x-1">
              {mobilePageNumbers.map((pageNumber) => (
                <Button
                  key={pageNumber}
                  variant={currentPage === pageNumber ? "default" : "outline"}
                  size="sm"
                  onClick={() => onPageChange(pageNumber)}
                  disabled={loading}
                  className="h-8 w-8 p-0 text-xs"
                  title={`Go to page ${pageNumber}`}
                >
                  {pageNumber}
                </Button>
              ))}
            </div>
            
            {/* Next Page */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages || loading}
              className="h-8 px-2"
              title="Next page"
            >
              <ChevronRight className="h-3 w-3" />
            </Button>
          </div>
          
          {/* Mobile Jump to First/Last (only if more than 5 pages) */}
          {totalPages > 5 && (
            <div className="flex justify-center space-x-2 mt-2">
              {currentPage > 3 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onPageChange(1)}
                  disabled={loading}
                  className="h-6 px-2 text-xs text-gray-500"
                >
                  First
                </Button>
              )}
              {currentPage < totalPages - 2 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onPageChange(totalPages)}
                  disabled={loading}
                  className="h-6 px-2 text-xs text-gray-500"
                >
                  Last
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Tablet Layout (640px - 1024px) */}
        <div className="hidden sm:block lg:hidden">
          <div className="flex flex-col space-y-3">
            {/* Tablet Results Info */}
            <div className="text-sm text-gray-700 text-center">
              Showing {startIndex + 1} to {Math.min(endIndex, totalItems)} of {totalItems} {itemName}
            </div>
            
            {/* Tablet Pagination Controls */}
            <div className="flex items-center justify-center space-x-2">
              {/* First Page */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(1)}
                disabled={currentPage === 1 || loading}
                className="h-8 px-2"
                title="First page"
              >
                <ChevronsLeft className="h-3 w-3" />
              </Button>
              
              {/* Previous Page */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1 || loading}
                className="h-8 px-2"
                title="Previous page"
              >
                <ChevronLeft className="h-3 w-3" />
              </Button>
              
              {/* Tablet Page Numbers (max 5) */}
              <div className="flex items-center space-x-1">
                {tabletPageNumbers.map((pageNumber) => (
                  <Button
                    key={pageNumber}
                    variant={currentPage === pageNumber ? "default" : "outline"}
                    size="sm"
                    onClick={() => onPageChange(pageNumber)}
                    disabled={loading}
                    className="h-8 w-8 p-0 text-sm"
                    title={`Go to page ${pageNumber}`}
                  >
                    {pageNumber}
                  </Button>
                ))}
              </div>
              
              {/* Next Page */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages || loading}
                className="h-8 px-2"
                title="Next page"
              >
                <ChevronRight className="h-3 w-3" />
              </Button>
              
              {/* Last Page */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(totalPages)}
                disabled={currentPage === totalPages || loading}
                className="h-8 px-2"
                title="Last page"
              >
                <ChevronsRight className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>

        {/* Desktop Layout (>= 1024px) */}
        <div className="hidden lg:block">
          <div className="flex items-center justify-between">
            {/* Desktop Results Info */}
            <div className="text-sm text-gray-700 flex-shrink-0">
              Showing {startIndex + 1} to {Math.min(endIndex, totalItems)} of {totalItems} {itemName}
              {totalPages > 1 && (
                <span className="text-gray-500 ml-2">
                  (Page {currentPage} of {totalPages})
                </span>
              )}
            </div>
            
            {/* Desktop Pagination Controls */}
            <div className="flex items-center space-x-2">
              {/* First Page */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(1)}
                disabled={currentPage === 1 || loading}
                className="h-9 px-3"
                title="First page"
              >
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              
              {/* Previous Page */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1 || loading}
                className="h-9 px-3"
                title="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              
              {/* Desktop Page Numbers with Ellipsis */}
              <div className="flex items-center space-x-1">
                {/* Show first page if not in visible range */}
                {desktopPageNumbers[0] > 1 && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onPageChange(1)}
                      disabled={loading}
                      className="h-9 w-9 p-0"
                      title="Go to page 1"
                    >
                      1
                    </Button>
                    {desktopPageNumbers[0] > 2 && (
                      <div className="flex items-center justify-center w-9 h-9">
                        <MoreHorizontal className="h-4 w-4 text-gray-400" />
                      </div>
                    )}
                  </>
                )}
                
                {/* Main page numbers */}
                {desktopPageNumbers.map((pageNumber) => (
                  <Button
                    key={pageNumber}
                    variant={currentPage === pageNumber ? "default" : "outline"}
                    size="sm"
                    onClick={() => onPageChange(pageNumber)}
                    disabled={loading}
                    className="h-9 w-9 p-0"
                    title={`Go to page ${pageNumber}`}
                  >
                    {pageNumber}
                  </Button>
                ))}
                
                {/* Show last page if not in visible range */}
                {desktopPageNumbers[desktopPageNumbers.length - 1] < totalPages && (
                  <>
                    {desktopPageNumbers[desktopPageNumbers.length - 1] < totalPages - 1 && (
                      <div className="flex items-center justify-center w-9 h-9">
                        <MoreHorizontal className="h-4 w-4 text-gray-400" />
                      </div>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onPageChange(totalPages)}
                      disabled={loading}
                      className="h-9 w-9 p-0"
                      title={`Go to page ${totalPages}`}
                    >
                      {totalPages}
                    </Button>
                  </>
                )}
              </div>
              
              {/* Next Page */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages || loading}
                className="h-9 px-3"
                title="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              
              {/* Last Page */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(totalPages)}
                disabled={currentPage === totalPages || loading}
                className="h-9 px-3"
                title="Last page"
              >
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default Pagination