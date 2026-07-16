import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-parse", "@napi-rs/canvas"],
};

export default withSentryConfig(nextConfig, {
  org: "getyourjob",
  project: "getyourjob-nextjs",
  silent: true,
  widenClientFileUpload: true,
});
