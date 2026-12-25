import type { NextConfig } from "next";

// On Vercel, stop the build with a clear message instead of publishing a site without data.
if (process.env.VERCEL && process.env.NODE_ENV === "production") {
  const value = (name: string) => process.env[name]?.trim() ?? "";
  const problems = [
    !/^(libsql|turso|https):\/\//.test(value("TURSO_DATABASE_URL")) && "TURSO_DATABASE_URL is missing or does not start with libsql://",
    !/^eyJ[\w.-]+$/.test(value("TURSO_AUTH_TOKEN")) && "TURSO_AUTH_TOKEN is missing or not a complete token",
  ].filter(Boolean);
  if (problems.length) throw new Error(`Vercel > Settings > Environment Variables: ${problems.join("; ")}. Fix this, then Redeploy.`);
  if (value("ADMIN_PASSWORD").length < 10) console.warn("ADMIN_PASSWORD is missing or shorter than 10 characters: /admin login stays closed.");
}

const config: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  serverExternalPackages: ["@libsql/client", "libsql"],
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
      ],
    }];
  },
};
export default config;
