import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/design", "/sign-in", "/account", "/army-list-builder"],
    },
    sitemap: "https://2ed1993.com/sitemap.xml",
  };
}
