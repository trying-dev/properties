import type { NextConfig } from 'next'
import path from 'path'

const nextConfig: NextConfig = {
  // Las pruebas de navegador compilan en otra carpeta para no chocar con un servidor de desarrollo abierto.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  sassOptions: {
    loadPaths: [path.resolve(process.cwd(), 'src/styles')],
    additionalData: '@use "variables" as *;',
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
      },
    ],
  },
}

export default nextConfig
