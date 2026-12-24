import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

/**
 * Matches a post either as one file or as index.md inside its own folder.
 *
 * A leading underscore keeps something out of the site, whether it is a file
 * or a folder: `_template/` is a folder meant to be copied, not published, and
 * without the second rule its index.md would become a page like any other.
 */
const posts = (base: string) =>
  glob({
    base,
    pattern: ["**/[!_]*.md", "!**/_*/**", "!**/README.md"],
    // "a-post/index.md" and "a-post.md" must land on the same address.
    generateId: ({ entry }) => entry.replace(/\.md$/, "").replace(/\/index$/, ""),
  });

/**
 * Markdown collections. Every entry here gets its own page on the site.
 *
 * A post is either a single file - 2026-09-04-a-post.md - or, when it has
 * pictures of its own, a folder holding index.md next to them:
 *
 *   content/news/2026-09-04-a-post/index.md
 *   content/news/2026-09-04-a-post/01-a-picture.jpg
 *
 * Both produce the same address, /news/2026-09-04-a-post.
 * Files whose name starts with "_" are templates and are never published.
 * Anything that lives on a shared page (publications, positions, awards,
 * student projects, media) is YAML instead - see src/lib/data.ts.
 *
 * Every schema is strict: a field it does not know stops the build. A plain
 * `z.object` drops one without a word, and a post written with `work:` for
 * `works:` was published with its papers missing.
 */

const link = z.strictObject({ label: z.string(), href: z.string() });

/**
 * A funder or a partner behind a project: the ERC and its scheme, a ministry,
 * or the company we are working with. Only `name` is required, so an entry can
 * be as short as "Airbus" or carry the whole grant reference.
 */
const backer = z.strictObject({
  /** The organisation, e.g. "European Research Council". */
  name: z.string(),
  /** Its scheme, e.g. "Starting Grant" or "Proof of Concept". */
  programme: z.string().optional(),
  /** Grant or contract number, shown as written. */
  reference: z.string().optional(),
  href: z.string().optional(),
  /** File name in content/logos/, when there is a logo for it. */
  logo: z.string().optional(),
});

const news = defineCollection({
  loader: posts("./content/news"),
  schema: ({ image }) =>
    z.strictObject({
      title: z.string(),
      date: z.date(),
      /** Optional: taken from the opening of the post when left out. */
      summary: z.string().optional(),
      image: image().optional(),
      imageAlt: z.string().optional(),
      /** Extra pictures. Two or more render as a carousel under the post. */
      gallery: z
        .array(z.strictObject({ src: image(), caption: z.string().optional() }))
        .default([]),
      /**
       * Papers the post is about, by their reference in publications.yaml:
       * ["C42", "C41"]. Each is shown in full underneath, so a post never has
       * to spell out authors and venue that are already written down once.
       */
      works: z.array(z.string()).default([]),
      tags: z.array(z.string()).default([]),
      draft: z.boolean().default(false),
    }),
});

/**
 * The funded projects the lab runs. Everything below `summary` is optional, so
 * a project can start as a title and a paragraph and gain its funding, its
 * papers, and its people as they arrive.
 */
const research = defineCollection({
  loader: posts("./content/research"),
  schema: ({ image }) =>
    z.strictObject({
      title: z.string(),
      summary: z.string(),
      order: z.number().default(100),
      /** Short name the project goes by, e.g. "iSwarm" or "Aerosense". */
      acronym: z.string().optional(),
      /** When it runs, written however it should read: "2023 - 2028". */
      period: z.string().optional(),
      /** Who pays for it. */
      funding: z.array(backer).default([]),
      /** Who we run it with - companies, institutes, other groups. */
      partners: z.array(backer).default([]),
      /**
       * Papers from the project, by their reference in publications.yaml:
       * ["J20", "C15", "U1"]. Each one is shown in full, as on the
       * publications page, in the order written here.
       */
      works: z.array(z.string()).default([]),
      /**
       * People on the project. A folder name under content/team links to that
       * person; anything else is shown as plain text.
       */
      members: z.array(z.string()).default([]),
      /**
       * Anything else worth pointing at: the project's own site, a dataset,
       * the code, a television piece that cannot be embedded.
       */
      links: z.array(link).default([]),
      image: image().optional(),
      imageAlt: z.string().optional(),
      /** Extra pictures. Two or more render as a carousel under the post. */
      gallery: z
        .array(z.strictObject({ src: image(), caption: z.string().optional() }))
        .default([]),
      tags: z.array(z.string()).default([]),
      draft: z.boolean().default(false),
    }),
});

const team = defineCollection({
  loader: posts("./content/team"),
  schema: ({ image }) =>
    z.strictObject({
      name: z.string(),
      role: z.string(),
      /**
       * Only needed under team/members/, to say which block someone belongs
       * in. Files under team/visitors/ and team/alumni/ take their group from
       * the folder they are in.
       */
      group: z.enum(["lead", "postdoc", "phd", "assistant"]).optional(),
      order: z.number().default(100),
      summary: z.string(),
      /** Optional: the first picture in the person's folder is used otherwise. */
      photo: image().optional(),
      /** Alumni/visitor only: where they are now, or when they visited. */
      note: z.string().optional(),
      links: z.array(link).default([]),
      draft: z.boolean().default(false),
    }),
});

/**
 * The robots the lab flies and drives.
 *
 * Deliberately not a datasheet. `role` says what a machine is to the lab and
 * `summary` how it is used; `specs` carries only the two or three numbers a
 * reader would actually ask about. Anything more belongs in the body, or in
 * the paper the machine was built for - hardware dates, the reason it was
 * built does not.
 */
const fleet = defineCollection({
  loader: posts("./content/fleet"),
  schema: ({ image }) =>
    z.strictObject({
      name: z.string(),
      /** What it is to the lab, e.g. "Fixed-wing testbed". */
      role: z.string(),
      /** Which block of the fleet page it belongs in. */
      group: z.enum(["fixed-wing", "rotorcraft", "rover", "ground", "retired"]),
      order: z.number().default(100),
      summary: z.string(),
      /** How many there are. A swarm is worth counting; a one-off is not. */
      count: z.number().int().positive().optional(),
      /**
       * The few numbers worth showing, in the order written. Free text on both
       * sides, so "Endurance" / "45 min" reads the way it would be said.
       */
      specs: z.array(z.strictObject({ label: z.string(), value: z.string() })).default([]),
      /** Optional: the first picture in the folder is used otherwise. */
      photo: image().optional(),
      /** Retired only: when it flew, or what took its place. */
      note: z.string().optional(),
      /**
       * The funded projects it works on, by folder name in content/research/.
       * Named `research` rather than `projects` because content/projects/ is a
       * different thing - the software, tutorials and hardware bookshelf.
       */
      research: z.array(z.string()).default([]),
      links: z.array(link).default([]),
      draft: z.boolean().default(false),
    }),
});

/**
 * The bookshelf: the things the lab has built and their documentation.
 *
 * An entry is a *project*, not a repository. The Python simulation environment
 * is one project made of half a dozen repos; a tutorial is a PDF and no repo at
 * all; the autopilot is a project whose code is not public yet. So `repos` is a
 * list with a role against each, and everything about where the code lives is
 * optional - what a project is does not depend on having one.
 *
 * The body is where the documentation goes: how the pieces fit, why it exists,
 * what it replaced. Reference and install steps belong in the repo, which is
 * the only copy that cannot go stale.
 */
const projects = defineCollection({
  loader: posts("./content/projects"),
  schema: ({ image }) =>
    z.strictObject({
      title: z.string(),
      /** What it is in a few words, e.g. "Simulation and analysis stack". */
      role: z.string(),
      /** Which shelf it sits on. */
      group: z.enum(["software", "hardware", "tutorial"]),
      order: z.number().default(100),
      summary: z.string(),
      /**
       * Where it stands, when that is worth saying: "Not public yet", "Work in
       * progress". Left out for anything simply finished and available.
       */
      status: z.string().optional(),
      /** The repositories it is made of, each with what it does. */
      repos: z
        .array(
          z.strictObject({
            name: z.string(),
            href: z.string(),
            role: z.string(),
            /**
             * Which part of the project it is. The same idea as a robot's
             * `group:`, one level down: what someone reads first, what holds
             * the pipeline together, and what is there to be copied from.
             */
            group: z.enum(["core", "tooling", "example"]).default("core"),
            /** What it needs, by `name` above. Drawn as the dependency list. */
            needs: z.array(z.string()).default([]),
          }),
        )
        .default([]),
      /** Documentation sites, PDFs, anything else worth pointing at. */
      links: z.array(link).default([]),
      /** Papers it implements, by their reference in publications.yaml. */
      works: z.array(z.string()).default([]),
      image: image().optional(),
      imageAlt: z.string().optional(),
      draft: z.boolean().default(false),
    }),
});

const pages = defineCollection({
  loader: posts("./content/pages"),
  schema: z.strictObject({
    title: z.string(),
    tagline: z.string().optional(),
  }),
});

export const collections = { news, research, team, fleet, projects, pages };
