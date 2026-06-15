/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: ["localhost:3000"],
    },
    serverComponentsExternalPackages: [
      "@anthropic-ai/sdk",
      "openai",
      "@prisma/client",
      "prisma",
    ],
  },
};

export default nextConfig;
