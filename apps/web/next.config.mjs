/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@onepay/types"],
  turbopack: {},
  devIndicators: false,
};

export default nextConfig;
