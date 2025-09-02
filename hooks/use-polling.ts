"use client";

import { useEffect, useRef, useCallback, useState } from 'react';
import { usePathname } from 'next/navigation';
import { hasCustomerRelevantChanges } from '@/lib/utils/data-comparison';

export interface PollingOptions<T> {
  /**
   * Function to fetch fresh data
   */
  fetchFunction: () => Promise<T | null>;
  
  /**
   * Function to extract customer-visible fields for comparison
   */
  customerFieldsExtractor: (data: T) => any;
  
  /**
   * Polling interval in milliseconds (default: 10000ms = 10 seconds)
   */
  interval?: number;
  
  /**
   * Array of path patterns where polling should be active
   * e.g., ['/orders/', '/quotes/'] for detail pages
   */
  activeRoutePatterns: string[];
  
  /**
   * Current data to compare against
   */
  currentData: T | null;
  
  /**
   * Callback when new data is available
   */
  onDataUpdate: (newData: T) => void;
  
  /**
   * Callback for polling errors (optional)
   */
  onError?: (error: Error) => void;
  
  /**
   * Whether polling is enabled (default: true)
   */
  enabled?: boolean;
  
  /**
   * Function to check if polling should continue based on current data state
   * Return false to stop polling (e.g., for completed orders/quotes)
   */
  shouldContinuePolling?: (data: T | null) => boolean;
}

export interface PollingState {
  isPolling: boolean;
  lastPollTime: Date | null;
  pollCount: number;
  error: Error | null;
}

/**
 * Custom hook for client-side polling with intelligent lifecycle management
 * 
 * Features:
 * - Only polls when user is on matching detail pages
 * - Stops when browser tab is inactive or user navigates away
 * - Compares data and only triggers updates for customer-relevant changes
 * - Proper cleanup on unmount
 * - TypeScript support with generic data types
 */
export function usePolling<T>(options: PollingOptions<T>): PollingState {
  const {
    fetchFunction,
    customerFieldsExtractor,
    interval = 10000, // 10 seconds default
    activeRoutePatterns,
    currentData,
    onDataUpdate,
    onError,
    enabled = true,
    shouldContinuePolling,
  } = options;

  const pathname = usePathname();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastDataRef = useRef<T | null>(currentData);
  
  const [pollingState, setPollingState] = useState<PollingState>({
    isPolling: false,
    lastPollTime: null,
    pollCount: 0,
    error: null,
  });

  // Check if current route matches polling patterns
  const isActiveRoute = useCallback((): boolean => {
    return activeRoutePatterns.some(pattern => pathname.includes(pattern));
  }, [pathname, activeRoutePatterns]);

  // Check if tab is visible
  const isTabVisible = useCallback((): boolean => {
    return document.visibilityState === 'visible';
  }, []);

  // Check if polling should continue based on data state
  const shouldPoll = useCallback((): boolean => {
    if (!enabled || !isActiveRoute() || !isTabVisible()) {
      return false;
    }
    
    // Check if we should continue polling based on current data state
    if (shouldContinuePolling && !shouldContinuePolling(currentData)) {
      return false;
    }
    
    return true;
  }, [enabled, isActiveRoute, isTabVisible, shouldContinuePolling, currentData]);

  // Main polling function
  const poll = useCallback(async (): Promise<void> => {
    if (!shouldPoll()) {
      return;
    }

    try {
      setPollingState(prev => ({ ...prev, error: null }));
      
      const newData = await fetchFunction();
      
      if (newData) {
        // Check if there are customer-relevant changes
        const hasChanges = hasCustomerRelevantChanges(
          lastDataRef.current,
          newData,
          customerFieldsExtractor
        );

        if (hasChanges) {
          lastDataRef.current = newData;
          onDataUpdate(newData);
        }
      }

      setPollingState(prev => ({
        ...prev,
        lastPollTime: new Date(),
        pollCount: prev.pollCount + 1,
      }));
    } catch (error) {
      const pollError = error instanceof Error ? error : new Error('Polling failed');
      setPollingState(prev => ({ ...prev, error: pollError }));
      onError?.(pollError);
    }
  }, [
    shouldPoll,
    fetchFunction,
    customerFieldsExtractor,
    onDataUpdate,
    onError,
  ]);

  // Start polling
  const startPolling = useCallback((): void => {
    if (intervalRef.current) {
      return; // Already polling
    }

    setPollingState(prev => ({ ...prev, isPolling: true }));
    
    // Initial poll
    poll();
    
    // Set up interval
    intervalRef.current = setInterval(poll, interval);
  }, [poll, interval]);

  // Stop polling
  const stopPolling = useCallback((): void => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    setPollingState(prev => ({ ...prev, isPolling: false }));
  }, []);

  // Handle visibility change and state changes
  const handlePollingConditionChange = useCallback((): void => {
    if (shouldPoll()) {
      startPolling();
    } else {
      stopPolling();
    }
  }, [shouldPoll, startPolling, stopPolling]);

  // Effect to manage polling lifecycle
  useEffect(() => {
    // Update last data reference when currentData changes
    lastDataRef.current = currentData;
    
    handlePollingConditionChange();

    // Listen for visibility changes
    document.addEventListener('visibilitychange', handlePollingConditionChange);

    // Cleanup on unmount or dependency changes
    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', handlePollingConditionChange);
    };
  }, [
    handlePollingConditionChange,
    stopPolling,
    currentData,
  ]);

  // Effect to handle route changes
  useEffect(() => {
    handlePollingConditionChange();
  }, [pathname, handlePollingConditionChange]);

  return pollingState;
}

/**
 * Specialized hook for order polling
 */
export function useOrderPolling(
  orderId: string,
  currentOrder: any,
  onOrderUpdate: (order: any) => void,
  onError?: (error: Error) => void
) {
  const { extractCustomerOrderFields } = require('@/lib/utils/customer-fields');
  
  return usePolling({
    fetchFunction: async () => {
      const { getOrderById } = await import('@/lib/api/orders');
      return await getOrderById(orderId);
    },
    customerFieldsExtractor: extractCustomerOrderFields,
    activeRoutePatterns: ['/orders/'],
    currentData: currentOrder,
    onDataUpdate: onOrderUpdate,
    onError,
    shouldContinuePolling: (order) => {
      // Stop polling for completed order statuses
      if (!order) return true; // Continue if no data yet
      
      const completedStatuses = ['delivered', 'cancelled'];
      return !completedStatuses.includes(order.status?.toLowerCase());
    },
  });
}

/**
 * Specialized hook for quote polling
 */
export function useQuotePolling(
  quoteId: string,
  currentQuote: any,
  onQuoteUpdate: (quote: any) => void,
  onError?: (error: Error) => void
) {
  const { extractCustomerQuoteFields } = require('@/lib/utils/customer-fields');
  
  return usePolling({
    fetchFunction: async () => {
      const { getQuote, transformQuoteForUI } = await import('@/lib/api/quotes');
      const backendQuote = await getQuote(quoteId);
      return backendQuote ? transformQuoteForUI(backendQuote) : null;
    },
    customerFieldsExtractor: extractCustomerQuoteFields,
    activeRoutePatterns: ['/quotes/'],
    currentData: currentQuote,
    onDataUpdate: onQuoteUpdate,
    onError,
    shouldContinuePolling: (quote) => {
      // Stop polling for finalized quote statuses
      if (!quote) return true; // Continue if no data yet
      
      const finalizedStatuses = ['quote_accepted', 'quote_rejected', 'quote_expired'];
      return !finalizedStatuses.includes(quote.status?.toLowerCase());
    },
  });
}