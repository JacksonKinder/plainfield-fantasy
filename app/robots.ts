import type { MetadataRoute } from "next";

// A private league site: ask every crawler to stay out. The pages also carry a noindex tag and sit behind the password.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
