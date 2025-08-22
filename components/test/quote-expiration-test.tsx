'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  getQuoteExpirationStatus, 
  calculateTimeLeft, 
  isUrgent, 
  isExpired, 
  formatExpirationDate 
} from '@/lib/utils/quote-expiration'
import { Clock, AlertTriangle, CheckCircle } from 'lucide-react'

export function QuoteExpirationTest() {
  const [testResults, setTestResults] = useState<any[]>([])

  // Test cases with different expiration scenarios
  const testQuotes = [
    {
      id: "Q001",
      status: "sent",
      validUntil: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days from now
      description: "Active quote (2 days left)"
    },
    {
      id: "Q002", 
      status: "sent",
      validUntil: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(), // 12 hours from now
      description: "Urgent quote (12 hours left)"
    },
    {
      id: "Q003",
      status: "sent", 
      validUntil: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(), // 3 hours from now
      description: "Critical quote (3 hours left)"
    },
    {
      id: "Q004",
      status: "sent",
      validUntil: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
      description: "Expired quote (-2 hours)"
    },
    {
      id: "Q005",
      status: "sent",
      validUntil: null,
      description: "No expiry set"
    },
    {
      id: "Q006",
      status: "quote_accepted",
      validUntil: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(), // 1 hour ago
      description: "Accepted quote (should show 'Quote finalized' and no expiration logic)"
    },
    {
      id: "Q007",
      status: "quote_rejected",
      validUntil: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(), // 5 hours from now
      description: "Rejected quote (should show 'Quote finalized' even with future validUntil)"
    },
    {
      id: "Q008",
      status: "cancelled",
      validUntil: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
      description: "Cancelled quote (should show 'Quote finalized' and no expiration logic)"
    }
  ]

  const runTests = () => {
    const results = testQuotes.map(quote => {
      const expirationStatus = getQuoteExpirationStatus(quote.validUntil, quote.status)
      
      return {
        ...quote,
        expirationStatus,
        timeLeft: calculateTimeLeft(quote.validUntil),
        isUrgent: isUrgent(quote.validUntil),
        isExpired: isExpired(quote.validUntil),
        formattedDate: formatExpirationDate(quote.validUntil)
      }
    })
    
    setTestResults(results)
  }

  const testBackendAPI = async () => {
    try {
      // Test expiration statistics API
      const statsResponse = await fetch('/api/admin/quotes/process-expired?action=stats')
      const statsData = await statsResponse.json()
      
      // Test quotes requiring attention API
      const attentionResponse = await fetch('/api/admin/quotes/process-expired?action=attention&limit=10')
      const attentionData = await attentionResponse.json()
      
      console.log('📊 Expiration Statistics:', statsData)
      console.log('⚠️ Quotes Requiring Attention:', attentionData)
      
      alert(`API Test Results:\nStats: ${JSON.stringify(statsData.data, null, 2)}\nAttention Quotes: ${attentionData.count} quotes`)
    } catch (error) {
      console.error('API Test Error:', error)
      alert('API Test Failed - Check console for details')
    }
  }

  const getUrgencyColor = (urgencyLevel: string) => {
    switch (urgencyLevel) {
      case 'expired': return 'text-red-600 bg-red-50 border-red-200'
      case 'critical': return 'text-red-600 bg-red-50 border-red-200'
      case 'urgent': return 'text-orange-600 bg-orange-50 border-orange-200'
      default: return 'text-green-600 bg-green-50 border-green-200'
    }
  }

  return (
    <Card className="w-full max-w-6xl mx-auto">
      <CardHeader>
        <CardTitle>Quote Expiration Logic Test Suite</CardTitle>
        <div className="flex gap-2">
          <Button onClick={runTests}>Run Expiration Tests</Button>
          <Button onClick={testBackendAPI} variant="outline">Test Backend APIs</Button>
        </div>
      </CardHeader>
      
      <CardContent>
        {testResults.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold mb-4">Test Results</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {testResults.map((result) => (
                <div
                  key={result.id}
                  className={`p-4 border rounded-lg ${getUrgencyColor(result.expirationStatus.urgencyLevel)}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold">{result.id}</h4>
                    <Badge 
                      variant={result.expirationStatus.statusBadge.variant as any}
                      className="text-xs"
                    >
                      {result.expirationStatus.statusBadge.text}
                    </Badge>
                  </div>
                  
                  <p className="text-sm text-gray-600 mb-3">{result.description}</p>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center">
                      <Clock className="h-4 w-4 mr-2" />
                      <span>Time Left: {result.timeLeft}</span>
                    </div>
                    
                    {result.validUntil && (
                      <div className="flex items-center">
                        <span className="mr-2">📅</span>
                        <span>Valid Until: {result.formattedDate}</span>
                      </div>
                    )}
                    
                    <div className="flex items-center space-x-4 text-xs">
                      <span className={result.isExpired ? 'text-red-600' : 'text-gray-500'}>
                        {result.isExpired ? '🔴' : '🟢'} Expired: {result.isExpired.toString()}
                      </span>
                      <span className={result.isUrgent ? 'text-orange-600' : 'text-gray-500'}>
                        {result.isUrgent ? '🟡' : '🟢'} Urgent: {result.isUrgent.toString()}
                      </span>
                    </div>
                    
                    {result.expirationStatus.shouldAutoTransition && (
                      <div className="flex items-center text-red-600 text-xs">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        Should Auto-Transition to Expired
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-semibold mb-2">Test Summary</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-red-600 font-medium">Expired: </span>
                  {testResults.filter(r => r.expirationStatus.urgencyLevel === 'expired').length}
                </div>
                <div>
                  <span className="text-red-600 font-medium">Critical: </span>
                  {testResults.filter(r => r.expirationStatus.urgencyLevel === 'critical').length}
                </div>
                <div>
                  <span className="text-orange-600 font-medium">Urgent: </span>
                  {testResults.filter(r => r.expirationStatus.urgencyLevel === 'urgent').length}
                </div>
                <div>
                  <span className="text-green-600 font-medium">Active: </span>
                  {testResults.filter(r => r.expirationStatus.urgencyLevel === 'normal').length}
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}