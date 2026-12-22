/** On every answer. The rules that change each time are in src/proxy.ts. */
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  // The microphone is for voice messages.
  'Permissions-Policy': 'microphone=(self), camera=(), geolocation=(), payment=(), usb=(), display-capture=()',
};

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Profile pictures of the sign-in services. Also in check_picture(), in the database.
    remotePatterns: [
      'avatars.githubusercontent.com',
      'lh3.googleusercontent.com',
      'media.licdn.com',
      'platform-lookaside.fbsbx.com',
    ].map((hostname) => ({ protocol: 'https', hostname })),
  },
  poweredByHeader: false,
  // Only the files that run: tools/pack.mjs adds those of socket.js.
  output: 'standalone',
  headers: async () => [{ source: '/:path*', headers: Object.entries(securityHeaders).map(([key, value]) => ({ key, value })) }],
};

export default nextConfig;
