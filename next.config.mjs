/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Profile pictures of the sign-in services
    remotePatterns: [
      'avatars.githubusercontent.com',
      'lh3.googleusercontent.com',
      'media.licdn.com',
      'platform-lookaside.fbsbx.com',
    ].map((hostname) => ({ protocol: 'https', hostname })),
  },
  poweredByHeader: false,
};

export default nextConfig;
