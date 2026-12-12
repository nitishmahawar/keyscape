import type { MetadataRoute } from "next";
import { indexable, siteUrl } from "./site";

export default function sitemap(): MetadataRoute.Sitemap {
  return indexable ? [{ url: siteUrl }] : [];
}
