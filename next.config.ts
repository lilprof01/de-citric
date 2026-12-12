import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Enables "use cache" / cacheTag: public content is read from the DB and stays prerendered.
  cacheComponents: true,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    // Only uploads (any cloud name), no query strings.
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com", pathname: "/*/image/upload/**", search: "" }],
  },
};

export default nextConfig;
