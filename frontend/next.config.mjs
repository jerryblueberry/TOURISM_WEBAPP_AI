/** @type {import('next').NextConfig} */
const nextConfig = {
    // Image optimization - CDN optimized
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'fakestoreapi.com',
                port: '',
                pathname: '/**',
            },
            {
                protocol: 'https',
                hostname: 'res.cloudinary.com', // Cloudinary CDN
                port: '',
                pathname: '/**',
            },
            {
                protocol: 'https',
                hostname: 'images.unsplash.com',
                port: '',
                pathname: '/**',
            },
            {
                protocol: 'https',
                hostname: 'yatrahimalaya.com',
                port: '',
                pathname: '/**',
            },
            {
                protocol: 'https',
                hostname: 'www.yatrahimalaya.com',
                port: '',
                pathname: '/uploads/**',
            },
            {
                protocol: 'http',
                hostname: 'localhost',
                port: '4000',
                pathname: '/uploads/**',
            },
            // Same-origin via Next /uploads rewrite (PUBLIC_UPLOAD_URL=http://localhost:3000/uploads)
            {
                protocol: 'http',
                hostname: 'localhost',
                port: '3000',
                pathname: '/uploads/**',
            },
            {
                protocol: 'http',
                hostname: '127.0.0.1',
                port: '3000',
                pathname: '/uploads/**',
            },
            {
                protocol: 'http',
                hostname: '127.0.0.1',
                port: '4000',
                pathname: '/uploads/**',
            },
        ],
        formats: ['image/avif', 'image/webp'], // Modern formats for better compression
        deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
        imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
        // Match qualities used across the site (Next 16 will require this)
        qualities: [75, 80, 85, 88, 90, 100],
        minimumCacheTTL: 31536000, // 1 year cache for CDN images
        dangerouslyAllowSVG: false,
    },
    
    // Production optimizations
    compress: true,
    poweredByHeader: false,
    
    // React strict mode for better development experience
    reactStrictMode: true,

    // Proxy legacy /api/* client calls to Express (except Next-only revalidate)
    async rewrites() {
        const api = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');
        // api base is typically http://localhost:4000/api — derive origin for /uploads
        const apiOrigin = api.replace(/\/api\/?$/, '');
        return [
            {
                source: '/api/upload',
                destination: `${api}/upload`,
            },
            {
                source: '/api/:path*',
                destination: `${api}/:path*`,
            },
            {
                // Same-origin media for admin + site (Docker & local)
                source: '/uploads/:path*',
                destination: `${apiOrigin}/uploads/:path*`,
            },
        ];
    },
    
    // Headers for security and performance
    async headers() {
        return [
            {
                source: '/:path*',
                headers: [
                    {
                        key: 'X-DNS-Prefetch-Control',
                        value: 'on'
                    },
                    {
                        key: 'X-Frame-Options',
                        value: 'SAMEORIGIN'
                    },
                    {
                        key: 'X-Content-Type-Options',
                        value: 'nosniff'
                    },
                    {
                        key: 'Referrer-Policy',
                        value: 'origin-when-cross-origin'
                    },
                ],
            },
            {
                // Cache static assets aggressively
                source: '/:path*\\.(jpg|jpeg|png|gif|ico|svg|webp|avif|mp4|woff|woff2|ttf|eot)',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=31536000, immutable',
                    },
                ],
            },
        ];
    },
    
    // Experimental features for better performance
    experimental: {
        optimizePackageImports: ['lucide-react', 'react-hot-toast', 'swr'],
        // Requires optional `critters` dep; disabled so Docker/Alpine builds stay reliable.
        optimizeCss: false,
        // Enable faster navigation
        scrollRestoration: true,
    },
    
    // Production optimizations for faster navigation
    onDemandEntries: {
        // Keep pages in memory for faster navigation
        maxInactiveAge: 10 * 60 * 1000, // keep compiled pages 10 min (dev: avoids recompiling on revisit)
        pagesBufferLength: 20,
    },
    
    // Next splits production bundles per page by itself; a custom splitChunks here once put admin code on every public page
    turbopack: {},
};

export default nextConfig;