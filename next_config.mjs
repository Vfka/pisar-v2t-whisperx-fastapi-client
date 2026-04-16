/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: '/api/whisper/:path*',
        destination: `https://whisper.lytar.ru/:path*`,
      },
    ];
  },
};

export default nextConfig;
