# Swarm Systems Lab website

Astro, static output, Tailwind v4, Bun. Every push to `master` publishes to
<https://www.swarmsystemslab.eu> within minutes, with no review in between.
Several people maintain this repository, each often through Claude, so what
keeps it in order is that everyone follows the same few rules.

Where everything goes is in the README, loaded here:

@README.md

This file is only what the README does not say: how to work, what to ask, and
what no check can catch. Read further when the task needs it:

| Before                                             | Read                                                               |
| -------------------------------------------------- | ------------------------------------------------------------------ |
| adding or changing an entry                        | the `README.md` and `_template/index.md` of its folder             |
| pictures, captions, crops, video, links, summaries | [content/README.md](content/README.md)                             |
| a paper's explainer or playground                  | [content/interactive/README.md](content/interactive/README.md)     |
| changing anything outside `content/`               | [docs/developing.md](docs/developing.md), the sections it bears on |

## Every task, in this order

1. **Start from the latest.** `git status`, then `git pull --ff-only`. If there
   are changes you did not make, leave them alone and say so.
2. **Look before adding.** Search `content/` for the paper, person or event. It
   may be there already, or be an entry to update rather than a new one. Open
   the most recent entry of the same kind and match its shape and length.
3. **Ask for what is missing**, all at once, before writing. See below.
4. **Make the change in `content/` only.** A request for content never needs an
   edit in `src/` or `tools/`. If it seems to, stop and say why.
5. **Run `bun run build`.** It checks the organisation, every field, and every
   internal link. Fix the cause of an error, in the content. Never loosen a
   check, rename a published folder, or delete someone's entry to get past one.
   If `bun` is not installed, say so and offer to install it: without a build,
   the work is not done.
6. **Look at the result.** Find the new text in `dist/`, or take a screenshot. A
   passing build does not mean the page reads well.
7. **Report** the files changed, the address of the page, and anything you
   assumed.
8. **Commit and push only when asked**, since pushing publishes. Commit only the
   files of this task, with a message like the ones in `git log`:
   `content: news post on the visit to Zaragoza`.

## Never invent, always ask

- **Facts.** Names, dates, authors, venues, DOIs, grant numbers, specifications,
  who is in a photo. Take them from the person or from the source itself. Leave
  an optional field out rather than guess it.
- **Which project a paper belongs to.** Two projects fund the lab now: iSwarm
  and Aerosense. Recent papers have all been iSwarm. If it is not clear, ask.
- **Whether something may be public yet.** Before writing anything new about how
  positioning, localization, UWB or Aerosense works, or about unpublished
  results, demos or partners, ask whether it is cleared for publication. What
  the site already says may be repeated, not extended. This repository is
  public: a commit is a publication, even with `draft: true`, on a branch, or
  removed later.

## Tasks with more than one step

**A new paper**

1. Add it at the top of its list in `content/publications.yaml`, with the next
   free reference: `U` in review, `J` journal, `C` conference, `T` tech note.
2. Add that reference to `works:` in `content/research/<project>/index.md`, in
   the same order as the others there. Only if no project paid for it, write
   `project: none` on the paper instead.
3. Run `bun run publications:enrich -- --dry-run`. It searches for every paper
   with a gap, not only the new one. Add by hand the `doi:` and `pdf:` of the
   new paper, after checking that the title and authors are the same.
4. Offer a news post, with the reference in its `works:`.

**A preprint is accepted.** Move its entry to `journal:` or `conference:` and
give it the next reference there; do not add a second one. Update the venue,
year and DOI, keep the title so that its address survives, and replace the old
reference everywhere: `grep -rn '"U3"' content`.

**A news post.** Two or three short paragraphs in the lab's voice, "we". The
folder and `date:` carry the same day, the day it happened. Name papers by
`works:` and link people and projects by their address on the site.

**Someone leaves.** Move the folder with `git mv` from `members/` to `alumni/`,
drop `group:`, add a `note:`. The address stays the same.

**An explainer or playground.** The HTML is generated in the paper's own
repository and copied here. Never edit it here: the next copy would undo it.
Say what to change at the source.

## How it is written

- Plain, short sentences. No marketing words, and no claim the source does not
  make.
- British or American spelling, whichever the file already uses. Prose uses `-`,
  not em dashes.
- Captions come only from a `media.yaml`, never from a file name. Say what the
  picture shows, and name people only when told who they are.
- The words on a page are in `content/pages.yaml`; none are in `src/`.

## Working on the code

Code goes on a branch and through a pull request, where
`.github/workflows/check.yml` runs the build and the type check. Then another
maintainer looks at it.

```sh
bun run check:content   # how content/ is organised, in under a second
bun run build           # that, then every schema, then every internal link
bun run check           # types across .astro files
bun run format          # Prettier
```

Four ideas hold the codebase together. Keep them:

- **Content is files, code is code.** A page is `<Page name="fleet">` around its
  own content, and its words come from that block of `pages.yaml`. A second
  language is then a copy of a content file.
- **Blocks, not fields per page.** `before:` and `after:` take `heading`, `note`
  and `prose` on every page, and `labels:` is a free-form map. Adding a page or
  a footnote never edits a schema.
- **Failures are loud and specific.** Prefer an error that names the file and
  the fix over a silent fallback. A blank strip on a page is what nobody
  notices.
- **Media is one thing.** Pictures, our clips and YouTube videos are the same
  kind of item, framed by the same `media.yaml` and drawn by `Picture.astro`.

When you add a field, add it to the schema, to the collection's
`_template/index.md`, and to its README. When you find a mistake the build let
through, add it to `tools/check-content.mjs`. When you change how something
works, correct the document that describes it in the same commit.

### Known rough edges

- The YouTube channel address is written three times: once in
  `content/media.yaml` and twice in `site.yaml` (`community` and `social`).
- `content/media.yaml` holds the settings of the media page.
  `content/media/media.yaml` holds its captions and videos. Same name, unrelated
  jobs.
- `content/research/` holds _funded_ projects, and `content/projects/` holds
  software, hardware and tutorials. A robot names the first kind in `research:`.
- `content/research/iSwarm/` and `content/fleet/st_rover/` break the naming rule.
  They stay: renaming them breaks their addresses.
- `site.yaml` also holds sentences to translate (the description, the community
  blurbs, `fromTheField.heading`), so a translation is more than `pages.yaml`.
