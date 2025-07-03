// Utility to debug CSS variables
// Run this in browser console to check if CSS variables are properly defined

export function debugCSSVariables() {
  const root = document.documentElement;
  const computedStyle = getComputedStyle(root);
  
  const cssVariables = [
    '--background',
    '--foreground', 
    '--card',
    '--card-foreground',
    '--popover',
    '--popover-foreground',
    '--primary',
    '--primary-foreground',
    '--secondary',
    '--secondary-foreground',
    '--muted',
    '--muted-foreground',
    '--accent',
    '--accent-foreground',
    '--destructive',
    '--destructive-foreground',
    '--border',
    '--input',
    '--ring',
    '--radius',
    '--chart-1',
    '--chart-2',
    '--chart-3',
    '--chart-4',
    '--chart-5',
    '--sidebar-background',
    '--sidebar-foreground',
    '--sidebar-primary',
    '--sidebar-primary-foreground',
    '--sidebar-accent',
    '--sidebar-accent-foreground',
    '--sidebar-border',
    '--sidebar-ring'
  ];

  console.log('🎨 CSS Variables Debug Report:');
  console.log('==============================');
  
  const missing = [];
  const defined = [];
  
  cssVariables.forEach(variable => {
    const value = computedStyle.getPropertyValue(variable).trim();
    if (value) {
      defined.push({ variable, value });
      console.log(`✅ ${variable}: ${value}`);
    } else {
      missing.push(variable);
      console.log(`❌ ${variable}: UNDEFINED`);
    }
  });
  
  console.log('\n📊 Summary:');
  console.log(`✅ Defined: ${defined.length}`);
  console.log(`❌ Missing: ${missing.length}`);
  
  if (missing.length > 0) {
    console.log('\n🚨 Missing variables:', missing);
  }
  
  return { defined, missing };
}

// Auto-run if in browser
if (typeof window !== 'undefined') {
  // @ts-ignore
  window.debugCSSVariables = debugCSSVariables;
  console.log('💡 Run debugCSSVariables() in console to check CSS variables');
}