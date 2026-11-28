import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Keep server-only packages out of client bundles */
  serverExternalPackages: ["@prisma/client", "nodemailer", "imapflow", "mailparser", "node-cron"],
};

export default nextConfig;
