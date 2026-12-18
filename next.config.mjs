/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export so the room can be hosted anywhere (Vercel, GitHub Pages, a folder).
  output: 'export',
  // Relative asset paths, so the exported folder also works when served from a sub-path.
  assetPrefix: process.env.RELATIVE_ASSETS ? '.' : undefined,
  images: { unoptimized: true },
  reactStrictMode: true,
};
export default nextConfig;
