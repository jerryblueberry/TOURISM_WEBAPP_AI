const PUBLIC_PAGES = '/((?!admin|api|_next|uploads)[^.]*)';
const PERSONAL_COOKIES = [
    { type: 'cookie', key: 'admin_token' },
    { type: 'cookie', key: 'yh_theme_preview' },
    { type: 'cookie', key: 'app-language', value: 'fr' },
];
const KEEP_AT_CLOUDFLARE = [
    // Fresh for 10 minutes; for a day after that the kept page is still shown while a new one is fetched
    { key: 'Cloudflare-CDN-Cache-Control', value: 'public, max-age=600, stale-while-revalidate=86400' },
    { key: 'Cache-Tag', value: 'page' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
    // Image optimization - CDN optimized
    images: {
        remotePatterns: [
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
            // Production optimizer reads photos from the API on the Docker network
            {
                protocol: 'http',
                hostname: 'backend',
                port: '4000',
                pathname: '/uploads/**',
            },
        ],
        // Every size, format and quality is a separate file the server has to make once, so keep these lists short.
        // One format: AVIF is several times slower to make, and Cloudflare would mix up two formats on one address.
        formats: ['image/webp'],
        deviceSizes: [640, 828, 1200, 1920, 2560],
        imageSizes: [48, 96, 128, 256, 384],
        // 75 everywhere (the default); 90 only for photos opened full screen. Any other value fails to load.
        qualities: [75, 90],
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
            // Public pages in English may be kept by Cloudflare close to visitors. They are cleared after every admin
            // change and release (backend/src/lib/cdnCache.js). French, admins and theme previews always get a fresh page.
            // Next's own page data (_rsc) is a different answer on the same path, so each kind needs its own marker.
            {
                source: PUBLIC_PAGES,
                missing: [...PERSONAL_COOKIES, { type: 'header', key: 'rsc' }, { type: 'query', key: '_rsc' }],
                headers: KEEP_AT_CLOUDFLARE,
            },
            {
                source: PUBLIC_PAGES,
                has: [{ type: 'header', key: 'rsc' }, { type: 'query', key: '_rsc' }],
                missing: PERSONAL_COOKIES,
                headers: KEEP_AT_CLOUDFLARE,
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