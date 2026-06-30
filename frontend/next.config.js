/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Produces a self-contained .next/standalone server, convenient for PM2 on the VPS.
  output: 'standalone',
};

module.exports = nextConfig;
