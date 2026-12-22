/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  distDir: process.env.NODE_ENV === 'production' ? '.next' : '.next-dev',
  allowedDevOrigins: ['ais-dev-*.run.app', '*.run.app', 'localhost', '127.0.0.1'],
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
  },
  // Performance: compress responses
  compress: true,
  // Reduce bundle size: remove source maps in production
  productionBrowserSourceMaps: false,
  outputFileTracingExcludes: {
    '*': [
      './.next-dev/**/*',
      './.playwright-cli/**/*',
      './public/**/*',
      './supabase/**/*',
      './**/*.test.ts',
    ],
  },
  // Experimental perf: package import optimization + memory cap for 4GB container
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-tabs'],
    webpackMemoryOptimizations: true,
    webpackBuildWorker: false,
    cpus: 1,
    staticGenerationMaxConcurrency: 2,
    staticGenerationMinPagesPerWorker: 100,
  },
}

nextConfig.webpack = (config, { dev, isServer }) => {
  if (!isServer) config.output.globalObject = 'self'
  if (!dev) {
    config.cache = false
    config.parallelism = 1
  }
  config.watchOptions = {
    ...config.watchOptions,
    ignored: /node_modules|\.next|\.next-dev|\.playwright-cli/,
  }
  return config
}
export default nextConfig
