import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // The self-hosting guide is gone: the app signs in only to the hosted
      // service, so there is no server for a visitor to run. Old links and
      // search results land on the download section instead of a 404.
      { source: "/self-host", destination: "/#download", permanent: true },
    ];
  },
};

export default nextConfig;
