import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* * 1. React Strict Mode
   * We turn this OFF to prevent double-initialization of the Webcam and AI Models 
   * in development mode (which causes "Camera already in use" errors).
   */
  reactStrictMode: false,

  /*
   * 2. Image Configuration
   * Allows loading profile pictures from Google Auth or Supabase Storage.
   */
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com', // Google Profile Images
      },
      // If you are using Supabase Storage for avatars, uncomment this:
      // {
      //   protocol: 'https',
      //   hostname: 'your-project-id.supabase.co',
      // },
    ],
  },

  /*
   * 3. Webpack Config (Optional but helpful for Tesseract/WASM)
   * Ensures compatibility with certain node modules if needed.
   */
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false, // Fixes 'fs' module not found errors in some client-side libraries
    };
    return config;
  },
};

export default nextConfig;