// Quick test script to verify carrier assignment API
// Run with: node debug-assignment.js

async function testAssignmentAPI() {
  const baseURL = 'http://localhost:3000' // Adjust if your server runs on different port
  
  console.log('🧪 Testing Carrier Assignment API...\n')
  
  try {
    // 1. Test if the assignment endpoint exists
    console.log('1. Testing API endpoint availability...')
    const testResponse = await fetch(`${baseURL}/api/admin/quotes/1/assign-carrier`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    })
    
    console.log(`   GET /assign-carrier status: ${testResponse.status}`)
    
    if (testResponse.status === 401) {
      console.log('   ✅ Endpoint exists (401 = authentication required)')
    } else if (testResponse.status === 200) {
      console.log('   ✅ Endpoint accessible')
      const data = await testResponse.json()
      console.log('   Response:', data)
    } else {
      console.log(`   ⚠️  Unexpected status: ${testResponse.status}`)
    }
    
    // 2. Test carrier quotes endpoint
    console.log('\n2. Testing carrier quotes endpoint...')
    const quotesResponse = await fetch(`${baseURL}/api/admin/carrier-quotes?quote_id=1`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    })
    
    console.log(`   GET /carrier-quotes status: ${quotesResponse.status}`)
    
    if (quotesResponse.status === 200) {
      const quotesData = await quotesResponse.json()
      console.log('   ✅ Carrier quotes endpoint working')
      console.log(`   Found ${quotesData.data?.quotes?.length || 0} quotes`)
      
      // Check if assignment fields are present
      if (quotesData.data?.quotes?.length > 0) {
        const sampleQuote = quotesData.data.quotes[0]
        const hasAssignmentFields = 'assignedToQuote' in sampleQuote
        console.log(`   Assignment fields present: ${hasAssignmentFields ? '✅' : '❌'}`)
        
        console.log('   Sample quote keys:', Object.keys(sampleQuote))
        
        // Check for assignment-related fields even if not exactly named
        const assignmentKeys = Object.keys(sampleQuote).filter(key => 
          key.toLowerCase().includes('assign')
        )
        console.log('   Assignment-related keys found:', assignmentKeys)
        
        if (hasAssignmentFields) {
          console.log('   Sample assignment data:', {
            assignedToQuote: sampleQuote.assignedToQuote,
            assignmentPriority: sampleQuote.assignmentPriority,
            assignedAt: sampleQuote.assignedAt
          })
        } else {
          // Let's see what values these keys have
          console.log('   Checking assignment field values:')
          console.log('   assignedToQuote:', sampleQuote.assignedToQuote)
          console.log('   assignedAt:', sampleQuote.assignedAt)
          console.log('   assignmentPriority:', sampleQuote.assignmentPriority)
          console.log('   assignmentNotes:', sampleQuote.assignmentNotes)
        }
      }
    } else {
      console.log(`   ❌ Error: ${quotesResponse.status}`)
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message)
    console.log('\n💡 Make sure your development server is running on http://localhost:3000')
  }
}

// Run the test
testAssignmentAPI()