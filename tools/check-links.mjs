import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Stops the build when a page links to something on this site that is not there.
 *
 * Looks at the finished HTML rather than the content, so it covers a link
 * written in a post, one in a `.yaml` file, and one a component works out. It
 * is also what catches a renamed folder: the pages that still use the old
 * address are named.
 *
 * Outside links are not followed: a build that needs other people's servers to
 * answer would fail for reasons that are not ours. Anchors are not checked
 * either. The interactive pages are left out, being made elsewhere.
 */

const SKIP = "interactive";
const LINK = /<(?:a|img|script|link|iframe|source|video)\b[^>]*?\s(?:href|src|poster)="(\/[^"]*)"/g;

function* pages(folder, root) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) {
      if (relative(root, path) !== SKIP) yield* pages(path, root);
    } else if (entry.name.endsWith(".html")) {
      yield path;
    }
  }
}

const decode = (path) => {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
};

export default function checkLinks() {
  let base = "";
  return {
    name: "check-links",
    hooks: {
      "astro:config:done": ({ config }) => {
        base = config.base.replace(/\/$/, "");
      },
      "astro:build:done": ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const answers = new Map();

        const found = (address) => {
          if (!answers.has(address)) {
            const inside = address.startsWith(`${base}/`) || address === base;
            const target = join(root, decode(address.slice(base.length)));
            const there =
              inside &&
              existsSync(target) &&
              (statSync(target).isFile() || existsSync(join(target, "index.html")));
            answers.set(address, there);
          }
          return answers.get(address);
        };

        const broken = new Map();
        for (const page of pages(root, root)) {
          for (const [, link] of readFileSync(page, "utf8").matchAll(LINK)) {
            if (link.startsWith("//")) continue;
            const address = link.replace(/&#38;|&amp;/g, "&").split(/[?#]/)[0];
            if (found(address)) continue;
            const from = `/${relative(root, page).replace(/(^|\/)index\.html$/, "")}`;
            broken.set(address, (broken.get(address) ?? new Set()).add(from));
          }
        }

        if (broken.size > 0) {
          const lines = [...broken].map(([address, from]) => {
            const shown = [...from].slice(0, 3).join(", ");
            const more = from.size > 3 ? ` and ${from.size - 3} more` : "";
            return `  - ${address}, linked from ${shown}${more}`;
          });
          throw new Error(
            `Links to pages that do not exist:\n${lines.join("\n")}\n` +
              `An address is the folder name: content/research/aerosense/ is /research/aerosense.\n`,
          );
        }
        logger.info(`${answers.size} internal links, none broken`);
      },
    },
  };
}
