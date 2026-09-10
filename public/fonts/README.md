# Fonts

The three typefaces are **self-hosted here and used by default**. The site makes no request to
`fonts.googleapis.com` or `fonts.gstatic.com` at runtime.

- `fonts.css` — `@font-face` rules pointing at the local `.woff2` files
- 18 `.woff2` files — latin + latin-ext subsets only, ~500 KB total, of which a page loads four

Licensing and the family/weight table: [LICENSES.md](LICENSES.md). All three are SIL OFL 1.1,
which permits self-hosting and commercial use.

## Switching back to the Google Fonts CDN

If your organisation would rather use the CDN, replace these lines in `src/pages/index.html`:

```html
<link rel="preload" as="font" type="font/woff2" href="/fonts/archivo-800-latin.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="/fonts/public-sans-400-latin.woff2" crossorigin>
<link rel="stylesheet" href="/fonts/fonts.css">
```

with:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800&family=Public+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap">
```

Self-hosting is the recommended option: it is faster after the first paint, removes a third-party
dependency, and avoids the privacy questions that come with a CDN font request.

## Adding a weight

The CSS variables in `src/styles/tokens.css` (`--disp`, `--body`, `--mono`) already carry system
fallbacks, so a missing weight degrades rather than breaks. To add one, download the subset from
Google Fonts, drop the `.woff2` here, and add a matching `@font-face` block to `fonts.css`.
