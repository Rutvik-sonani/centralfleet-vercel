// Test script for enhanced order details API
// Run with: node test-enhanced-order-api.js

const API_BASE = 'http://localhost:3000/api'

async function testEnhancedOrderAPI() {
  try {
    console.log('🧪 Testing Enhanced Order Details API...\n')
    
    // Test cases
    const testCases = [
      {
        name: 'Fetch enhanced order by string ID',
        endpoint: '/orders/ORD-20250120-0001?enhanced=true',
        method: 'GET'
      },
      {
        name: 'Fetch enhanced order by numeric ID',
        endpoint: '/orders/1?enhanced=true',
        method: 'GET'
      },
      {
        name: 'Fetch standard order (backward compatibility)',
        endpoint: '/orders/1',
        method: 'GET'
      }
    ]
    
    for (const testCase of testCases) {
      console.log(`🔍 ${testCase.name}`)
      console.log(`   GET ${API_BASE}${testCase.endpoint}`)
      
      try {
        const response = await fetch(`${API_BASE}${testCase.endpoint}`, {
          method: testCase.method,
          headers: {
            'Content-Type': 'application/json'
          }
        })
        
        const data = await response.json()
        
        if (response.ok) {
          console.log('   ✅ Success')
          
          // Validate enhanced response structure
          if (testCase.endpoint.includes('enhanced=true')) {
            const order = data.order
            const requiredFields = [
              'id', 'status', 'statusLabel', 'orderDate', 'estimatedDelivery',
              'vehicle', 'route', 'quote', 'carrier', 'timeline', 'updates'
            ]
            
            const missingFields = requiredFields.filter(field => !(field in order))
            if (missingFields.length === 0) {
              console.log('   ✅ Enhanced response structure valid')
              
              // Log sample data structure
              console.log('   📝 Sample structure:')
              console.log(`      - ID: ${order.id}`)
              console.log(`      - Status: ${order.statusLabel}`)
              console.log(`      - Vehicle: ${order.vehicle.year} ${order.vehicle.make} ${order.vehicle.model}`)
              console.log(`      - Timeline steps: ${order.timeline.length}`)
              console.log(`      - Updates: ${order.updates.length}`)
            } else {
              console.log(`   ⚠️  Missing fields: ${missingFields.join(', ')}`)
            }
          }
        } else {
          console.log(`   ❌ Error: ${data.error || 'Unknown error'}`)
        }
      } catch (error) {
        console.log(`   ❌ Network error: ${error.message}`)
      }
      
      console.log('') // Add spacing
    }
    
    console.log('🏁 Test completed')
    
  } catch (error) {
    console.error('❌ Test suite error:', error)
  }
}

// Validation helper for enhanced order structure
function validateEnhancedOrderStructure(order) {
  const errors = []
  
  // Required fields validation
  const requiredFields = {
    'id': 'string',
    'status': 'string', 
    'statusLabel': 'string',
    'orderDate': 'string',
    'estimatedDelivery': 'string',
    'vehicle': 'object',
    'route': 'object',
    'quote': 'object',
    'carrier': 'object',
    'timeline': 'object',
    'updates': 'object'
  }
  
  Object.entries(requiredFields).forEach(([field, type]) => {
    if (!(field in order)) {
      errors.push(`Missing required field: ${field}`)
    } else if (type === 'object' && typeof order[field] !== 'object') {
      errors.push(`Field ${field} should be ${type}, got ${typeof order[field]}`)
    } else if (type === 'string' && typeof order[field] !== 'string') {
      errors.push(`Field ${field} should be ${type}, got ${typeof order[field]}`)
    }
  })
  
  // Vehicle structure validation
  if (order.vehicle) {
    const vehicleFields = ['year', 'make', 'model', 'vin', 'condition', 'transportType']
    vehicleFields.forEach(field => {
      if (!(field in order.vehicle)) {
        errors.push(`Missing vehicle field: ${field}`)
      }
    })
  }
  
  // Route structure validation
  if (order.route) {
    ['pickup', 'delivery'].forEach(location => {
      if (!(location in order.route)) {
        errors.push(`Missing route.${location}`)
      } else {
        const locationFields = ['address', 'date', 'contact', 'phone']
        locationFields.forEach(field => {
          if (!(field in order.route[location])) {
            errors.push(`Missing route.${location}.${field}`)
          }
        })
      }
    })
  }
  
  // Timeline validation
  if (Array.isArray(order.timeline)) {
    order.timeline.forEach((step, index) => {
      const stepFields = ['step', 'completed', 'date', 'time']
      stepFields.forEach(field => {
        if (!(field in step)) {
          errors.push(`Missing timeline[${index}].${field}`)
        }
      })
    })
  }
  
  return errors
}

// Run the test
if (require.main === module) {
  testEnhancedOrderAPI()
}

module.exports = { testEnhancedOrderAPI, validateEnhancedOrderStructure }