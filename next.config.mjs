/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: [
    '@prisma/client',
    '.prisma/client',
    'prisma',
    '@react-pdf/renderer',
    '@react-pdf/layout',
    '@react-pdf/pdfkit',
    '@react-pdf/font',
  ],
  // Top-level in Next 15+ (not under experimental)
  allowedDevOrigins: [
    'dev.centralfleet.ca',
    '*.centralfleet.ca',
    'localhost:3000',
  ],
  // Helps clients hard-reload when a new deploy replaces Server Action IDs
  deploymentId: process.env.DEPLOYMENT_ID || process.env.npm_package_version || undefined,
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
}

export default nextConfig
