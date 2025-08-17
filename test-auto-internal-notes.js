const { chromium } = require('playwright');

async function testAutoInternalNotes() {
  console.log('🚀 Starting Auto Internal Notes functionality test...');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1000 // Slow down for visibility
  });
  
  const context = await browser.newContext();
  const page = await context.newPage();
  
  try {
    // Navigate to the order page
    console.log('📍 Navigating to order page...');
    await page.goto('http://localhost:3000/admin/orders/17');
    
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    
    // Check if we need to login first
    const loginForm = await page.locator('form').first();
    if (await loginForm.isVisible()) {
      console.log('🔐 Login required, attempting to login...');
      
      // Fill login form (adjust selectors as needed)
      await page.fill('input[type="email"]', 'admin@example.com');
      await page.fill('input[type="password"]', 'admin123');
      await page.click('button[type="submit"]');
      
      // Wait for redirect and then navigate to order page
      await page.waitForLoadState('networkidle');
      await page.goto('http://localhost:3000/admin/orders/17');
      await page.waitForLoadState('networkidle');
    }
    
    console.log('✅ Successfully navigated to order page');
    
    // Look for order details edit section
    const editButtons = await page.locator('button:has-text("Edit")').all();
    console.log(`📝 Found ${editButtons.length} edit button(s)`);
    
    if (editButtons.length === 0) {
      console.log('❌ No edit buttons found. Looking for order summary section...');
      
      // Look for order summary or pricing sections
      const summarySection = await page.locator('text=Order Summary, text=Pricing, text=Financial').first();
      if (await summarySection.isVisible()) {
        console.log('✅ Found order summary section');
        
        // Take a screenshot of current state
        await page.screenshot({ path: 'order-before-update.png', fullPage: true });
        console.log('📸 Screenshot taken: order-before-update.png');
      }
      
      // Check current internal notes
      const notesSection = await page.locator('text=Internal Notes').first();
      if (await notesSection.isVisible()) {
        console.log('✅ Found Internal Notes section');
        
        // Count existing notes
        const existingNotes = await page.locator('[class*="note"], [class*="message"]').count();
        console.log(`📝 Current internal notes count: ${existingNotes}`);
        
        // Look for any form inputs related to order summary
        const priceInputs = await page.locator('input[type="number"], input[name*="price"], input[name*="cost"], input[name*="margin"]').all();
        
        if (priceInputs.length > 0) {
          console.log(`💰 Found ${priceInputs.length} price-related input(s)`);
          
          // Update one of the pricing fields
          const priceInput = priceInputs[0];
          const currentValue = await priceInput.inputValue();
          const newValue = (parseFloat(currentValue) || 1000) + 100;
          
          console.log(`💡 Updating price from ${currentValue} to ${newValue}`);
          
          await priceInput.fill(newValue.toString());
          
          // Look for save/update button
          const saveButtons = await page.locator('button:has-text("Save"), button:has-text("Update"), button[type="submit"]').all();
          
          if (saveButtons.length > 0) {
            console.log('💾 Found save button, clicking...');
            await saveButtons[0].click();
            
            // Wait for the update to complete
            await page.waitForLoadState('networkidle');
            await page.waitForTimeout(2000);
            
            // Check if a new internal note was created
            const newNotesCount = await page.locator('[class*="note"], [class*="message"]').count();
            console.log(`📝 New internal notes count: ${newNotesCount}`);
            
            if (newNotesCount > existingNotes) {
              console.log('🎉 SUCCESS: Auto internal note was created!');
              
              // Look for the latest note
              const latestNote = await page.locator('[class*="note"], [class*="message"]').first();
              const noteText = await latestNote.textContent();
              console.log(`📄 Latest note content: ${noteText}`);
              
              // Take screenshot of final state
              await page.screenshot({ path: 'order-after-update.png', fullPage: true });
              console.log('📸 Screenshot taken: order-after-update.png');
              
            } else {
              console.log('⚠️  No new internal note detected');
            }
          } else {
            console.log('❌ No save button found');
          }
        } else {
          console.log('❌ No price input fields found');
        }
      } else {
        console.log('❌ Internal Notes section not found');
      }
    } else {
      // Click the first edit button if available
      console.log('🖱️  Clicking edit button...');
      await editButtons[0].click();
      await page.waitForTimeout(1000);
      
      // Continue with the test...
    }
    
    // Final screenshot
    await page.screenshot({ path: 'final-test-state.png', fullPage: true });
    console.log('📸 Final screenshot taken: final-test-state.png');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    await page.screenshot({ path: 'error-screenshot.png', fullPage: true });
    console.log('📸 Error screenshot taken: error-screenshot.png');
  } finally {
    await browser.close();
    console.log('🏁 Test completed');
  }
}

// Also test the API directly
async function testAPIDirectly() {
  console.log('\n🔧 Testing API directly...');
  
  try {
    // Test data for order update
    const orderUpdateData = {
      action: 'update_order',
      orderData: {
        customerPrice: '2500.00',
        carrierCost: '2000.00',
        margin: '500.00',
        marginPercent: '20'
      },
      author_id: 1,
      author_name: 'Test Admin'
    };
    
    const response = await fetch('http://localhost:3000/api/admin/orders/17', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(orderUpdateData)
    });
    
    const result = await response.json();
    console.log('📡 API Response:', result);
    
    if (result.success) {
      console.log('✅ API update successful');
      
      // Fetch the order to see if note was created
      const getResponse = await fetch('http://localhost:3000/api/admin/orders/17');
      const orderData = await getResponse.json();
      
      if (orderData.success && orderData.order.internalNotes) {
        console.log(`📝 Internal notes count: ${orderData.order.internalNotes.length}`);
        
        const latestNote = orderData.order.internalNotes[0];
        if (latestNote && latestNote.content.includes('Order summary updated')) {
          console.log('🎉 SUCCESS: Auto internal note found via API!');
          console.log(`📄 Note content: ${latestNote.content}`);
        }
      }
    } else {
      console.log('❌ API update failed:', result.error);
    }
    
  } catch (error) {
    console.error('❌ API test failed:', error);
  }
}

// Run both tests
testAutoInternalNotes()
  .then(() => testAPIDirectly())
  .catch(console.error);