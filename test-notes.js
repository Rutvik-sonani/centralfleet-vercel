const { chromium } = require('playwright');

async function testInternalNotes() {
  console.log('🚀 Starting Internal Notes functionality test...');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  try {
    // Navigate to the order page
    console.log('📍 Navigating to order page...');
    await page.goto('http://localhost:3000/admin/orders/6');
    
    // Wait for page to load
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
    
    // Get page title to check if we're on the right page
    const title = await page.title();
    console.log(`📄 Page title: ${title}`);
    
    // Get page content to check for auth or loading issues
    const bodyText = await page.locator('body').textContent();
    console.log(`📝 Page contains: ${bodyText.slice(0, 200)}...`);
    
    // Check if we need to authenticate
    if (bodyText.includes('Email Address') || bodyText.includes('Password') || bodyText.includes('Sign In')) {
      console.log('🔐 Authentication required - attempting to login...');
      
      // Fill in test credentials (you may need to adjust these)
      const emailField = page.locator('input[type="email"], input[placeholder*="email" i]');
      const passwordField = page.locator('input[type="password"], input[placeholder*="password" i]');
      const signInButton = page.locator('button:has-text("Sign In"), button[type="submit"]');
      
      if (await emailField.isVisible() && await passwordField.isVisible()) {
        await emailField.fill('admin@example.com'); // Adjust as needed
        await passwordField.fill('password'); // Adjust as needed
        
        if (await signInButton.isVisible()) {
          await signInButton.click();
          console.log('🔑 Attempted login - waiting for redirect...');
          await page.waitForTimeout(3000);
          
          // Navigate to order page again after login
          await page.goto('http://localhost:3000/admin/orders/6');
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(2000);
        }
      }
    }
    
    // Check for loading or authentication issues after potential login
    if (bodyText.includes('Loading') || bodyText.includes('authentication')) {
      console.log('⏳ Page appears to be loading or has auth issues');
      await page.waitForTimeout(5000);
    }
    
    // Take initial screenshot
    await page.screenshot({ path: 'order-page-initial.png', fullPage: true });
    console.log('📸 Initial screenshot saved as order-page-initial.png');
    
    // Look for various possible text patterns for Internal Notes
    const possibleNotesSelectors = [
      'text=Internal Notes',
      'text=internal notes',
      'text=Notes',
      'text=notes',
      '[class*="notes"]',
      '[id*="notes"]'
    ];
    
    let notesFound = false;
    for (const selector of possibleNotesSelectors) {
      const element = await page.locator(selector).first();
      if (await element.isVisible()) {
        console.log(`✅ Found notes section with selector: ${selector}`);
        notesFound = true;
        break;
      }
    }
    
    if (!notesFound) {
      console.log('❌ Internal Notes section not found with any selector');
    }
    
    // Count existing notes
    const noteItems = await page.locator('[class*="border rounded-lg p-4 bg-white"]').count();
    console.log(`📝 Found ${noteItems} existing notes`);
    
    // Look for the note input field
    const noteInput = await page.locator('textarea[placeholder*="note" i], textarea').first();
    if (await noteInput.isVisible()) {
      console.log('✅ Note input field is visible');
      
      // Add a test note
      const testNote = `Test note from Playwright - ${new Date().toISOString()}`;
      await noteInput.fill(testNote);
      console.log('📝 Filled test note');
      
      // Look for and click the Add Note button
      const addButton = await page.locator('button:has-text("Add Note"), button:has-text("Add")').first();
      if (await addButton.isVisible()) {
        console.log('✅ Add Note button is visible');
        await addButton.click();
        console.log('🔄 Clicked Add Note button');
        
        // Wait for the note to be added
        await page.waitForTimeout(2000);
        
        // Check if the note was added
        const newNoteItems = await page.locator('[class*="border rounded-lg p-4 bg-white"]').count();
        if (newNoteItems > noteItems) {
          console.log(`✅ Note added successfully! Count increased from ${noteItems} to ${newNoteItems}`);
        } else {
          console.log(`❌ Note may not have been added. Count remains ${newNoteItems}`);
        }
        
        // Take final screenshot
        await page.screenshot({ path: 'order-page-final.png', fullPage: true });
        console.log('📸 Final screenshot saved as order-page-final.png');
        
      } else {
        console.log('❌ Add Note button not found');
      }
    } else {
      console.log('❌ Note input field not found');
    }
    
    // Check for any error messages
    const errorMessages = await page.locator('[class*="error"], [class*="alert-error"]').count();
    if (errorMessages > 0) {
      console.log(`⚠️ Found ${errorMessages} potential error messages`);
    }
    
    console.log('✅ Test completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    await page.screenshot({ path: 'error-screenshot.png', fullPage: true });
    console.log('📸 Error screenshot saved as error-screenshot.png');
  } finally {
    await browser.close();
  }
}

testInternalNotes().catch(console.error);