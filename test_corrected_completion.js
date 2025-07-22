// Test corrected completion triggers
console.log('Testing CORRECTED completion triggers...');

const scenarios = {
  // Scenario 1: Carriers contacted (sourcing completed)
  step1_carriersContacted: {
    carrierRequests: [
      { carrier: { rating: 4.2 } },
      { carrier: { rating: 4.8 } }
    ],
    carrierQuotes: [],
    status: 'sent',
    totalPrice: null
  },

  // Scenario 2: Quotes received (evaluation completed - CORRECTED)
  step2_quotesReceived: {
    carrierRequests: [
      { carrier: { rating: 4.2 } },
      { carrier: { rating: 4.8 } }
    ],
    carrierQuotes: [
      { status: 'RECEIVED', carrier: { rating: 4.2 } }
    ],
    status: 'ready_for_review',
    totalPrice: null
  },

  // Scenario 3: Carrier selected for quotes (assignment completed - CORRECTED)
  step3_carrierSelected: {
    carrierRequests: [
      { carrier: { rating: 4.2 } },
      { carrier: { rating: 4.8 } }
    ],
    carrierQuotes: [
      { status: 'RECEIVED', carrier: { rating: 4.2 }, selectedForCustomer: true }
    ],
    status: 'ready_for_review',
    totalPrice: null
  },

  // Scenario 4: Quote sent to customer (final decision current)
  step4_quoteSent: {
    carrierRequests: [
      { carrier: { rating: 4.2 } }
    ],
    carrierQuotes: [
      { status: 'RECEIVED', carrier: { rating: 4.2 }, selectedForCustomer: true }
    ],
    status: 'sent',
    totalPrice: 1500.00
  }
};

function testCorrectedCompletion(quote, scenarioName) {
  console.log(`\n=== ${scenarioName} ===`);
  
  const hasCarrierRequests = quote.carrierRequests && quote.carrierRequests.length > 0;
  const hasReceivedQuotes = quote.carrierQuotes?.filter(cq => cq.status === 'RECEIVED').length > 0;
  const hasSelectedForCustomer = quote.carrierQuotes?.filter(cq => cq.selectedForCustomer === true).length > 0;
  const quoteSentToCustomer = quote.totalPrice !== null;
  
  // Stage 2: Sourcing Carriers
  let sourcingStatus = 'pending';
  if (hasCarrierRequests) {
    sourcingStatus = 'completed';
  } else if (quote.status !== 'requested') {
    sourcingStatus = 'current';
  }
  
  // Stage 3: Carrier Evaluation (CORRECTED: completed when quotes received)
  let evaluationStatus = 'pending';
  if (hasReceivedQuotes) {
    evaluationStatus = 'completed';
  } else if (sourcingStatus === 'completed') {
    evaluationStatus = 'current';
  }
  
  // Stage 4: Carrier Assignment (CORRECTED: completed when carrier selected)
  let assignmentStatus = 'pending';
  if (hasSelectedForCustomer) {
    assignmentStatus = 'completed';
  } else if (evaluationStatus === 'completed') {
    assignmentStatus = 'current';
  }
  
  // Stage 5: Final Decision
  let finalStatus = 'pending';
  if (quote.status === 'accepted') {
    finalStatus = 'completed';
  } else if (quote.status === 'rejected') {
    finalStatus = 'failed';
  } else if (quoteSentToCustomer) {
    finalStatus = 'current';
  } else if (assignmentStatus === 'completed') {
    finalStatus = 'current';
  }
  
  console.log('Corrected Flow:');
  console.log(`2. Sourcing Carriers: ${sourcingStatus}`);
  console.log(`3. Carrier Evaluation: ${evaluationStatus}`);
  console.log(`4. Carrier Assignment: ${assignmentStatus}`);
  console.log(`5. Final Decision: ${finalStatus}`);
}

// Test all scenarios
Object.entries(scenarios).forEach(([name, scenario]) => {
  testCorrectedCompletion(scenario, name);
});

console.log('\n=== CORRECTED COMPLETION TRIGGERS ===');
console.log('✅ Evaluation: completed when QUOTES RECEIVED (not when carrier selected)');
console.log('✅ Assignment: completed when CARRIER SELECTED (not when quote sent)');
console.log('✅ Final Decision: current when assignment completed OR quote sent');
console.log('✅ Proper sequential progression with corrected completion triggers');