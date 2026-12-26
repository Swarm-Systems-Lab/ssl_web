// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import pruneUnusedAssets from "./tools/prune-assets.mjs";
import baseLinks from "./tools/base-links.mjs";
import interactive from "./tools/interactive.mjs";
import checkLinks from "./tools/check-links.mjs";

// The public URL of the site. Override with SITE_URL when deploying a preview
// or to a *.github.io/<repo> address instead of the custom domain.
const site = process.env.SITE_URL ?? "https://www.swarmsystemslab.eu";
// Sub-path the site is served from. "/" for a custom domain, "/<repo>/" for
// a project page such as https://swarm-systems-lab.github.io/ssl_web/.
const base = process.env.BASE_PATH ?? "/";

/**
 * Folders renamed after they were published. The old address sends the reader to
 * the new one, so links in papers, reports and other sites keep working. Never
 * remove a line; when renaming a published folder, add one.
 */
const renamed = {
  "/research/iSwarm": "/research/iswarm",
  "/fleet/st_rover": "/fleet/st-rover",
};

/**
 * Short addresses to cite in papers and proposals, where the address made from
 * a title is too long. Never remove or change a line once it is in print.
 */
const short = {
  "/ros-teams": "/publications/ros-packages-for-robot-teams-the-frame-they-are-written/explainer",
};

export default defineConfig({
  site,
  base,
  trailingSlash: "ignore",
  build: { format: "directory" },
  // Astro adds the base path to the old address but not to the new one.
  redirects: Object.fromEntries(
    Object.entries({ ...renamed, ...short }).map(([from, to]) => [
      from,
      base.replace(/\/$/, "") + to,
    ]),
  ),
  integrations: [sitemap(), interactive(), pruneUnusedAssets(), checkLinks()],
  // Site-relative links written in Markdown pick up the base path too.
  markdown: { rehypePlugins: [baseLinks(base)] },
  vite: {
    plugins: [tailwindcss()],
    // Never inline assets as base64 data URIs. Vite does this by default for
    // files under 4 kB, which would bury small GIFs and clips inside the HTML.
    build: { assetsInlineLimit: 0 },
  },
  image: {
    responsiveStyles: true,
    // YouTube's stills are fetched and cropped at build time, so the black
    // bands never reach a page and nothing is loaded from Google to show one.
    domains: ["i.ytimg.com"],
  },
});
