# Carrier Details API Design

## Missing API Endpoints Analysis

### 1. Documents Management API

**Endpoints Needed:**
```
GET    /api/admin/carriers/{id}/documents
POST   /api/admin/carriers/{id}/documents
PUT    /api/admin/carriers/{id}/documents/{documentId}
DELETE /api/admin/carriers/{id}/documents/{documentId}
```

**Data Structure:**
```typescript
interface CarrierDocument {
  id: string
  name: string
  type: 'insurance' | 'registration' | 'license' | 'certificate' | 'other'
  url: string
  uploadedAt: string
  expiryDate?: string
  status: 'valid' | 'expired' | 'pending'
  verifiedBy?: string
  verifiedAt?: string
  fileSize: number
  mimeType: string
}
```

### 2. Enhanced Analytics API

**Endpoints Needed:**
```
GET /api/admin/carriers/{id}/analytics
GET /api/admin/carriers/{id}/analytics/performance-trends
GET /api/admin/carriers/{id}/analytics/financial-summary
GET /api/admin/carriers/{id}/analytics/capacity-utilization
```

**Data Structure:**
```typescript
interface CarrierAnalytics {
  performanceMetrics: {
    onTimeDeliveryRate: number
    averageResponseTime: number
    customerSatisfactionScore: number
    damageClaimRate: number
  }
  financialMetrics: {
    totalRevenue: number
    averageJobValue: number
    paymentHistory: {
      onTime: number
      late: number
      outstanding: number
    }
  }
  capacityMetrics: {
    totalCapacity: number
    utilizationRate: number
    averageLoadTime: number
  }
  trends: {
    period: string
    revenue: number[]
    shipments: number[]
    onTimeRate: number[]
  }
}
```

### 3. Enhanced Performance API

**Endpoints Needed:**
```
GET /api/admin/carriers/{id}/performance/detailed
GET /api/admin/carriers/{id}/performance/benchmarks
GET /api/admin/carriers/{id}/performance/alerts
```

**Data Structure:**
```typescript
interface DetailedPerformance {
  kpis: {
    onTimeDelivery: number
    averageTransitTime: number
    fuelEfficiency: number
    safetyScore: number
  }
  benchmarks: {
    industryAverage: number
    topPerformers: number
    improvement: number
  }
  alerts: {
    id: string
    type: 'performance' | 'compliance' | 'financial'
    severity: 'low' | 'medium' | 'high' | 'critical'
    message: string
    createdAt: string
  }[]
}
```

### 4. Communication API Enhancement

**Additional Endpoints:**
```
GET    /api/admin/carriers/{id}/communications
POST   /api/admin/carriers/{id}/communications/bulk
GET    /api/admin/carriers/{id}/communications/templates
```

## Implementation Priority

1. **High Priority**: Documents API (compliance-critical)
2. **Medium Priority**: Enhanced Analytics API (business insights)
3. **Medium Priority**: Enhanced Performance API (operational monitoring)
4. **Low Priority**: Communication enhancements (existing functionality works)