# v0 CSS Classes Reference

## Common v0/shadcn-ui Tailwind Classes

### Background & Text Colors
```css
bg-background          /* Uses var(--background) */
text-foreground        /* Uses var(--foreground) */
bg-card               /* Uses var(--card) */
text-card-foreground  /* Uses var(--card-foreground) */
bg-primary            /* Uses var(--primary) */
text-primary-foreground /* Uses var(--primary-foreground) */
bg-secondary          /* Uses var(--secondary) */
text-secondary-foreground /* Uses var(--secondary-foreground) */
bg-muted              /* Uses var(--muted) */
text-muted-foreground /* Uses var(--muted-foreground) */
bg-accent             /* Uses var(--accent) */
text-accent-foreground /* Uses var(--accent-foreground) */
```

### Border & Ring Colors
```css
border-border         /* Uses var(--border) */
border-input          /* Uses var(--input) */
ring-ring             /* Uses var(--ring) */
```

### Border Radius
```css
rounded-lg            /* Uses var(--radius) */
rounded-md            /* Uses calc(var(--radius) - 2px) */
rounded-sm            /* Uses calc(var(--radius) - 4px) */
```

### Destructive (Error) Colors
```css
bg-destructive        /* Uses var(--destructive) */
text-destructive-foreground /* Uses var(--destructive-foreground) */
```

### Chart Colors
```css
bg-chart-1            /* Uses var(--chart-1) */
bg-chart-2            /* Uses var(--chart-2) */
bg-chart-3            /* Uses var(--chart-3) */
bg-chart-4            /* Uses var(--chart-4) */
bg-chart-5            /* Uses var(--chart-5) */
```

### Sidebar Colors (if using sidebar components)
```css
bg-sidebar            /* Uses var(--sidebar-background) */
text-sidebar-foreground /* Uses var(--sidebar-foreground) */
bg-sidebar-primary    /* Uses var(--sidebar-primary) */
text-sidebar-primary-foreground /* Uses var(--sidebar-primary-foreground) */
```

## Common v0 Component Patterns

### Button Variants
```tsx
<Button variant="default">     {/* bg-primary text-primary-foreground */}
<Button variant="destructive"> {/* bg-destructive text-destructive-foreground */}
<Button variant="outline">     {/* border border-input bg-background */}
<Button variant="secondary">   {/* bg-secondary text-secondary-foreground */}
<Button variant="ghost">       {/* hover:bg-accent hover:text-accent-foreground */}
<Button variant="link">        {/* text-primary underline-offset-4 */}
```

### Card Components
```tsx
<Card className="bg-card text-card-foreground border-border">
  <CardHeader>
    <CardTitle className="text-foreground">
    <CardDescription className="text-muted-foreground">
  </CardHeader>
  <CardContent>
    /* Content uses text-foreground by default */
  </CardContent>
</Card>
```

### Input Components
```tsx
<Input className="border-input bg-background text-foreground" />
```

## Troubleshooting

If you see undefined CSS variables:

1. Check that `/app/globals.css` is imported in `/app/layout.tsx`
2. Ensure all CSS variables are defined in `:root` and `.dark` selectors
3. Use the debug utility: `import { debugCSSVariables } from '@/lib/css-variables-debug'`
4. Run `debugCSSVariables()` in browser console to identify missing variables

## Dark Mode

The CSS variables automatically switch when the `dark` class is applied to the `html` or `body` element:

```tsx
<html className="dark">  {/* Enables dark mode */}
```

All components using the CSS variables will automatically adapt to dark mode.