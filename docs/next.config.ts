import { withBlackworkDocs } from '@blackwork/docs/next'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'export',
  distDir: 'dist',
  trailingSlash: true,
  images: { unoptimized: true },
  transpilePackages: ['blackwork', '@re-dev/react-truncate'],
}

export default withBlackworkDocs()(nextConfig)
