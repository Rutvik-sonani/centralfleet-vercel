/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: [
    '@react-pdf/renderer',
    '@react-pdf/layout',
    '@react-pdf/pdfkit',
    '@react-pdf/font',
  ],
  experimental: {
    // Allow requests from your dev domain
    allowedDevOrigins: [
      "https://dev.centralfleet.ca",
      "http://dev.centralfleet.ca",
      "https://portal.centralfleet.ca",
      "http://portal.centralfleet.ca",
      "http://localhost:3000",
      "http://localhost:3001"
    ],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'maps.googleapis.com' },
      { protocol: 'https', hostname: 'maps.gstatic.com' },
    ],
  },
  // Temporarily disable CSP headers for development
  // async headers() {
  //   return [
  //     {
  //       source: '/(.*)',
  //       headers: [
  //         {
  //           key: 'Content-Security-Policy',
  //           value: `
  //             default-src 'self';
  //             script-src 'self' 'unsafe-eval' 'unsafe-inline' https://maps.googleapis.com https://maps.gstatic.com https://js.stripe.com;
  //             style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://maps.googleapis.com;
  //             img-src 'self' data: blob: https://maps.googleapis.com https://maps.gstatic.com https://*.googlevideo.com;
  //             font-src 'self' https://fonts.gstatic.com;
  //             connect-src 'self' https://maps.googleapis.com https://maps.gstatic.com https://api.stripe.com;
  //             frame-src 'self' https://maps.googleapis.com https://js.stripe.com https://hooks.stripe.com;
  //           `.replace(/\s+/g, ' ').trim()
  //         }
  //       ]
  //     }
  //   ]
  // }
}

export default nextConfig