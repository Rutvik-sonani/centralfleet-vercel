"use client";

import React from 'react';
import { Badge } from '@/components/ui/badge';

interface PollingDebugProps {
  pollingState: {
    isPolling: boolean;
    lastPollTime: Date | null;
    pollCount: number;
    error: Error | null;
  };
  entityType: 'order' | 'quote';
  entityId: string;
  entityData?: any; // Current order or quote data
}

/**
 * Debug component to display polling status information
 * Only shows in development mode or when explicitly enabled
 */
export function PollingDebug({ pollingState, entityType, entityId, entityData }: PollingDebugProps) {
  // Only show in development
  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  const { isPolling, lastPollTime, pollCount, error } = pollingState;

  return (
    <div className="fixed bottom-4 left-4 bg-white border border-gray-300 rounded-lg shadow-lg p-3 text-xs font-mono z-50 max-w-xs">
      <div className="flex items-center gap-2 mb-2">
        <Badge variant={isPolling ? "default" : "secondary"}>
          {isPolling ? "Polling Active" : "Polling Inactive"}
        </Badge>
        <Badge variant="outline">
          {entityType.toUpperCase()}
        </Badge>
      </div>
      
      <div className="space-y-1 text-gray-600">
        <div>ID: {entityId}</div>
        <div>Poll Count: {pollCount}</div>
        {lastPollTime && (
          <div>Last Poll: {lastPollTime.toLocaleTimeString()}</div>
        )}
        
        {/* Show current status */}
        {entityData && (
          <div>
            Status: <span className="font-semibold">{entityData.status}</span>
          </div>
        )}
        
        {error && (
          <div className="text-red-600 text-xs">
            Error: {error.message}
          </div>
        )}
        
        <div className="pt-2 border-t border-gray-200">
          <div className="text-green-600">
            ✓ Route Detection
          </div>
          <div className="text-green-600">
            ✓ Tab Visibility
          </div>
          <div className="text-green-600">
            ✓ 10s Interval
          </div>
          {/* Show completion status */}
          {entityData && (() => {
            const completedOrderStatuses = ['delivered', 'cancelled'];
            const finalizedQuoteStatuses = ['quote_accepted', 'quote_rejected', 'quote_expired'];
            const isCompleted = entityType === 'order' 
              ? completedOrderStatuses.includes(entityData.status?.toLowerCase())
              : finalizedQuoteStatuses.includes(entityData.status?.toLowerCase());
            
            return isCompleted ? (
              <div className="text-orange-600">
                ⏹ Stopped (Completed)
              </div>
            ) : (
              <div className="text-green-600">
                ⚡ Active Polling
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}