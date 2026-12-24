import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

/**
 * Checks how content/ is organised, before every build.
 *
 * The schemas in src/ check one entry at a time: a field that is missing, of
 * the wrong type, or not a field at all. This checks what no schema can see
 * from inside one entry - that a folder is where the site looks for it, that a
 * template was filled in, that a reference means one paper, that a new paper
 * belongs to a project. Each of these used to build without a word and publish
 * something wrong, or nothing at all.
 *
 *   bun run check:content     on its own, in under a second
 *   bun run build             runs it first
 *
 * Every problem is reported at once, each with the file and what to do. When
 * one is a false alarm, change the rule here and say why; do not work around
 * it in the content.
 */

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const CONTENT = join(ROOT, "content");

/** What the site reads from the top of content/. Anything else is ignored by it. */
const TOP_LEVEL = new Set([
  ...["README.md", "awards.yaml", "pages.yaml", "positions.yaml"],
  ...["press.yaml", "publications.yaml", "site.yaml", "student-projects.yaml"],
  ...["covers", "fleet", "images", "interactive", "logos", "media", "news"],
  ...["pages", "projects", "research", "team"],
]);

/** Folders holding one folder per entry, and the template each is copied from. */
const COLLECTIONS = [
  { folder: "news", template: "news/_template" },
  { folder: "research", template: "research/_template" },
  { folder: "fleet", template: "fleet/_template" },
  { folder: "projects", template: "projects/_template" },
  { folder: "team/members", template: "team/_template" },
  { folder: "team/visitors", template: "team/_template" },
  { folder: "team/alumni", template: "team/_template" },
];

const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** The formats the site picks up. See src/lib/images.ts. */
const FORMATS = /\.(md|yaml|jpe?g|png|webp|avif|gif|mp4|webm|svg)$/;

const MB = 1024 * 1024;
/** Git keeps every version of a file forever. Long videos go on YouTube. */
const MAX_FILE = 10 * MB;
/** Every reader of an interactive page downloads it whole. */
const MAX_PAGE = 5 * MB;

/** Papers from this year on, and all those in review, must name their project. */
const PROJECT_SINCE = 2026;

const PAPER_LETTER = { preprint: "U", journal: "J", conference: "C", technote: "T" };
const PAPER_PAGES = { explainer: "explained.html", playground: "playground.html" };

const problems = [];
const problem = (where, what) => problems.push(`  - content/${where}: ${what}`);

const at = (path) => join(CONTENT, path);
const skipped = (name) => name.startsWith("_") || name.startsWith(".") || name === "README.md";
const list = (path) => readdirSync(at(path), { withFileTypes: true });
const flat = (text) => String(text).replace(/\s+/g, " ").trim();

function yaml(path, text) {
  try {
    return parse(text) ?? {};
  } catch (error) {
    problem(path, `is not valid YAML - ${error.message.split("\n")[0]}`);
    return {};
  }
}

/** An entry's frontmatter, and its text without comments. */
function readEntry(path) {
  const text = readFileSync(at(path), "utf8");
  const parts = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n([\s\S]*))?$/.exec(text);
  if (!parts) {
    problem(
      path,
      'has no frontmatter - the block between two "---" lines. Copy it from _template/',
    );
    return { data: {}, body: "" };
  }
  return {
    data: yaml(path, parts[1]),
    body: (parts[2] ?? "").replace(/<!--[\s\S]*?-->/g, "").trim(),
  };
}

const day = (date) => (date instanceof Date ? date.toISOString().slice(0, 10) : flat(date ?? ""));

// -- where things are, what they are called, how big they are ------------------

for (const { name } of list(".")) {
  if (!TOP_LEVEL.has(name) && !name.startsWith(".")) {
    problem(name, "is not something the site reads. The table in README.md says where things go");
  }
}

function walk(folder) {
  for (const entry of list(folder)) {
    const path = folder === "." ? entry.name : `${folder}/${entry.name}`;
    if (skipped(entry.name) || path === "interactive") continue;
    if (entry.isDirectory()) {
      walk(path);
      continue;
    }
    if (!FORMATS.test(entry.name)) {
      problem(
        path,
        `the site does not pick up "${extname(entry.name) || entry.name}" files. Convert it ` +
          `(photos to .jpg, clips to .mp4) and write the extension in lowercase`,
      );
    }
    const { size } = statSync(at(path));
    if (size > MAX_FILE) {
      problem(
        path,
        `is ${(size / MB).toFixed(1)} MB, over the limit of ${MAX_FILE / MB}. Shrink it, or put a long video on YouTube`,
      );
    }
  }
}
walk(".");

// -- entries -------------------------------------------------------------------

const entries = [];

for (const { folder, template } of COLLECTIONS) {
  const blank = readEntry(`${template}/index.md`);
  const blankOpening = flat(blank.body).slice(0, 60);

  for (const item of list(folder)) {
    if (skipped(item.name)) continue;
    const id = `${folder}/${item.name.replace(/\.md$/, "")}`;
    const name = basename(id);
    const path = item.isDirectory() ? `${folder}/${item.name}/index.md` : `${folder}/${item.name}`;

    if (!item.isDirectory() && !item.name.endsWith(".md")) {
      problem(path, "sits loose among the entries. Move it into the folder of the entry it is for");
      continue;
    }
    if (!existsSync(at(path))) {
      problem(id, `has no index.md, so it is not on the site. Copy one from content/${template}/`);
      continue;
    }
    if (!NAME.test(name)) {
      problem(id, "the name becomes the address: use only lowercase letters, digits and dashes");
    }

    const { data, body } = readEntry(path);
    entries.push({ folder, name, path, data });

    for (const field of ["title", "name", "role", "summary"]) {
      // A role can rightly be the template's: "Ph.D. student" is a real one.
      if (field === "role" && folder.startsWith("team/")) continue;
      if (data[field] && flat(data[field]) === flat(blank.data[field] ?? "")) {
        problem(path, `"${field}:" still holds the template's text`);
      }
    }
    if (blankOpening && flat(body).startsWith(blankOpening)) {
      problem(path, "the text is still the template's. Write it, or leave nothing below the ---");
    }

    if (folder === "news" && !name.startsWith(`${day(data.date)}-`)) {
      problem(
        path,
        `"date: ${day(data.date)}" and the folder name disagree. A post is YYYY-MM-DD-a-few-words, with the same date in both`,
      );
    }
  }
}

// -- people --------------------------------------------------------------------

const people = new Map();
for (const { folder, name, path } of entries) {
  if (!folder.startsWith("team/")) continue;
  if (people.has(name)) {
    problem(
      path,
      `${name} is also in ${people.get(name)}. Someone who moves on is moved, not copied`,
    );
  }
  people.set(name, folder);
}

/** A name written like a folder is meant as one; anything else is plain text. */
function checkMembers(where, members) {
  for (const member of Array.isArray(members) ? members : []) {
    if (/^[a-z0-9]+(-[a-z0-9]+)+$/.test(member) && !people.has(member)) {
      problem(
        where,
        `member "${member}" is no folder in content/team/. For someone who is not on the site, write the name as it should read: "Jane Doe"`,
      );
    }
  }
}

for (const { folder, path, data } of entries) {
  if (folder === "research") checkMembers(path, data.members);
}
const awards = yaml("awards.yaml", readFileSync(at("awards.yaml"), "utf8"));
for (const award of awards.items ?? []) checkMembers("awards.yaml", award.members);

// -- robots --------------------------------------------------------------------

const places = new Map();
for (const { folder, name, path, data } of entries) {
  if (folder !== "fleet" || data.order === undefined) continue;
  const place = `${data.group} ${data.order}`;
  if (places.has(place)) {
    problem(
      path,
      `"order: ${data.order}" is taken by ${places.get(place)} in the same block. Give each robot its own number, so the page follows it and not the alphabet`,
    );
  }
  places.set(place, name);
}

// -- papers --------------------------------------------------------------------

const PAPERS = "publications.yaml";
const file = yaml(PAPERS, readFileSync(at(PAPERS), "utf8"));
const papers = Object.entries(PAPER_LETTER).flatMap(([kind, letter]) =>
  (file[kind] ?? []).map((paper) => ({ ...paper, kind, letter, ref: String(paper.ref) })),
);

const funded = new Map();
for (const { folder, name, data } of entries) {
  if (folder !== "research" || data.draft) continue;
  for (const ref of Array.isArray(data.works) ? data.works : []) {
    funded.set(String(ref).toUpperCase(), name);
  }
}

/** Two entries sharing one of these are one paper written down twice. */
const seen = { ref: new Map(), title: new Map(), doi: new Map(), pdf: new Map() };
const same = {
  ref: (value) => value.toUpperCase(),
  title: (value) =>
    value
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim(),
  doi: (value) => value.toLowerCase().replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:)/, ""),
  pdf: (value) => value.toLowerCase(),
};

for (const paper of papers) {
  const { ref, kind, letter } = paper;

  if (!new RegExp(`^${letter}\\d+$`).test(ref)) {
    problem(PAPERS, `${ref} is under "${kind}:", where references are ${letter} and a number`);
  }

  for (const [field, known] of Object.entries(seen)) {
    if (!paper[field]) continue;
    const key = same[field](String(paper[field]));
    if (known.has(key)) {
      problem(
        PAPERS,
        field === "ref"
          ? `the reference ${ref} is used twice. Take the next free number`
          : `${ref} has the same ${field} as ${known.get(key)}. When a preprint is accepted, move its entry instead of adding another`,
      );
    }
    known.set(key, ref);
  }

  const recent = kind === "preprint" || paper.year >= PROJECT_SINCE;
  if (recent && paper.project !== "none" && !funded.has(ref.toUpperCase())) {
    problem(
      PAPERS,
      `${ref} belongs to no funded project. Add it to "works:" in content/research/<project>/index.md, ` +
        `or write "project: none" on the paper if no project paid for it`,
    );
  }
}

// -- the papers' own pages -------------------------------------------------------

for (const item of list("interactive")) {
  if (skipped(item.name)) continue;
  const folder = `interactive/${item.name}`;
  if (!item.isDirectory()) {
    problem(folder, "sits loose. Each paper's pages go in a folder of their own");
    continue;
  }
  if (!NAME.test(item.name)) {
    problem(folder, "use only lowercase letters, digits and dashes in the name");
  }

  for (const { name } of list(folder)) {
    if (skipped(name)) continue;
    const path = `${folder}/${name}`;
    const field = Object.keys(PAPER_PAGES).find((key) => PAPER_PAGES[key] === name);
    if (!field) {
      problem(path, "only explained.html and playground.html go here, each self-contained");
      continue;
    }

    const owners = papers.filter((paper) => paper[field] === path);
    if (owners.length !== 1) {
      problem(
        path,
        owners.length === 0
          ? `no paper points at it, so nobody can reach it. Add "${field}: ${path}" in publications.yaml`
          : `${owners.map((paper) => paper.ref).join(" and ")} all point at it. Each paper has its own`,
      );
    }

    const { size } = statSync(at(path));
    if (size > MAX_PAGE) {
      problem(path, `is ${(size / MB).toFixed(1)} MB, over the limit of ${MAX_PAGE / MB}`);
    }
    const loads =
      /<(?:script|img|iframe|link)\b[^>]*?\s(?:src|href)="(?!data:|#|javascript:)([^"]+)"/.exec(
        readFileSync(at(path), "utf8"),
      );
    if (loads) {
      problem(path, `loads "${loads[1].slice(0, 80)}". The page must be one self-contained file`);
    }
  }
}

// ------------------------------------------------------------------------------

if (problems.length > 0) {
  console.error(
    `content/ has ${problems.length} problem${problems.length === 1 ? "" : "s"}:\n\n` +
      `${problems.join("\n")}\n`,
  );
  process.exit(1);
}
console.log(`content/ is in order: ${entries.length} entries, ${papers.length} papers`);
