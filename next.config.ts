const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const config = {
  images: {
    remotePatterns: url
      ? [new URL("/storage/v1/object/public/drone-images/**", url)]
      : [],
  },
  experimental: {
    serverActions: { bodySizeLimit: "6mb" },
    cpus: 2,
    webpackBuildWorker: false,
    workerThreads: true,
  },
};

export default config;
