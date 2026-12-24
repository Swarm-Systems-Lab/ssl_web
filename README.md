# Swarm Systems Lab

The website of the [Swarm Systems Lab](https://www.swarmsystemslab.eu), University of Granada.

Everything you can edit lives in [`content/`](content). Push a change there and
the site rebuilds and republishes itself within a couple of minutes.

## Adding content

| I want to add…                    | Do this                                                                                                                                       |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| a news post                       | copy `_template/` in [`content/news/`](content/news)                                                                                          |
| a funded project                  | copy `_template/` in [`content/research/`](content/research)                                                                                  |
| a person                          | copy `_template/` in [`content/team/`](content/team) into `members/`, `visitors/`, or `alumni/`                                               |
| a robot                           | copy `_template/` in [`content/fleet/`](content/fleet)                                                                                        |
| software, hardware, or a tutorial | copy `_template/` in [`content/projects/`](content/projects)                                                                                  |
| the words on a page               | edit its block in [`content/pages.yaml`](content/pages.yaml)                                                                                  |
| tabs, footer, front-page strip    | edit [`content/site.yaml`](content/site.yaml)                                                                                                 |
| a photo, GIF, or clip             | drop the file in [`content/media/`](content/media)                                                                                            |
| a paper                           | add it at the top of its list in [`content/publications.yaml`](content/publications.yaml), then to its project - see [below](#adding-a-paper) |
| a paper's explainer or playground | see [`content/interactive/README.md`](content/interactive/README.md)                                                                          |
| an open position                  | add it to [`content/positions.yaml`](content/positions.yaml)                                                                                  |
| a TFM/TFG project                 | add it to [`content/student-projects.yaml`](content/student-projects.yaml)                                                                    |
| a cover for a page                | drop it in [`content/covers/`](content/covers), named after the page                                                                          |
| a logo for a link                 | drop it in [`content/logos/`](content/logos), named after the link                                                                            |
| an affiliation logo               | list it in `site.yaml`, drop the file in [`content/logos/`](content/logos)                                                                    |
| an award                          | add it to [`content/awards.yaml`](content/awards.yaml)                                                                                        |
| press or TV coverage              | add it to [`content/press.yaml`](content/press.yaml)                                                                                          |
| a crop or caption fix             | add `media.yaml` next to the picture - see [`content/README.md`](content/README.md)                                                           |
| a YouTube video                   | list it in [`content/media/media.yaml`](content/media/media.yaml)                                                                             |

News posts, funded projects, people, robots, lab projects, and papers each get
their own page. For a paper the address comes from its title, and for the rest
from the folder name, so do not rename a folder once it is published: the old address needs a redirect, in
`astro.config.mjs`. Everything
else appears on a single shared page. **Join us** is a small section of its own: a landing page
with **Open positions** and **Student projects** under it.

Anything with its own page gets its own folder, holding the text as `index.md`
and its pictures next to it:

```
content/news/2026-09-04-new-paper/
  index.md
  01-first-photo.jpg
```

Pictures in the folder are used automatically - the first as the header and the
thumbnail, the rest as a carousel. Nothing to list.

You never start from a blank file. Each collection has a `_template/` folder:
copy the whole thing, rename the copy after what you are adding, and fill it
in. It already holds `index.md` with every field explained, and a `media.yaml`
for the times a picture needs framing. A leading underscore is what keeps the
template itself off the site.

Media files are picked up automatically. Name them after their date -
`YYYY-MM-DD.jpg` - and write the caption in `content/media/media.yaml`. Keep GIFs and clips small, and
put long videos on [our YouTube channel](https://www.youtube.com/@SwarmSystemsLab)
instead. There is a worked example for every kind of picture (gallery, news,
research, people) in
[content/README.md](content/README.md#photos-gifs-and-video).

### Adding a paper

1. Add it at the top of its list in
   [`content/publications.yaml`](content/publications.yaml), with the next free
   reference. The top of that file explains the lists and the fields.
2. Add the reference to `works:` in the project that funded it, under
   [`content/research/`](content/research). If no project did, write
   `project: none` on the paper.
3. [Look up its DOI and PDF](#filling-in-dois-and-pdfs).
4. If it deserves a news post, name the paper there with `works:`.

When a preprint is accepted, move its entry to the new list instead of adding a
second one, and update its reference wherever it was used.

### If something is wrong

The build stops, and the message says which file it is and what to do. Look for
it in the Actions tab, or run the build yourself. It catches a missing or
misspelled field, a template left unfilled, a date that disagrees with its
folder, a paper listed twice or with no project, a file the site cannot use, and
a link to a page that is not there. The live site stays as it was until it is
fixed.

It cannot tell whether what you wrote is true, or ready to be public. This
repository is public, so a draft here can be read too.

### With Claude

Open this folder in Claude Code and say what you want in plain words: "Add a
news post: we presented two papers at ICRA in Vienna, here are the photos", or
"Ana joins as a new PhD student, her photo is in `~/Downloads/ana.jpg`". The
rules it follows are in [CLAUDE.md](CLAUDE.md).

## Running it locally

Requires [Bun](https://bun.sh). With `ffmpeg` installed too, our own clips get a
still frame; without it the build carries on.

```sh
bun install
bun run dev      # http://localhost:4321
```

`bun run build` checks everything and produces the static site in `dist/`.
`bun run check:content` runs only the check on how `content/` is organised, in
under a second.

### Filling in DOIs and PDFs

After adding papers to `content/publications.yaml`, let a script find their
links instead of looking them up by hand:

```sh
bun run publications:enrich -- --dry-run   # show what it would fill in
bun run publications:enrich                # write missing doi: and pdf: fields
bun run publications:enrich -- --verify    # check existing DOIs against Crossref
```

It searches OpenAlex and arXiv by title, only fills fields that are empty, and
lists any paper it could not match so you can add it by hand. It is never run
by the build - run it yourself and review the diff before committing. Details
in [docs/developing.md](docs/developing.md#filling-in-dois-and-pdfs).

Working on the code rather than the content? See [docs/developing.md](docs/developing.md).

## TODO list

- [ ] NEWS: Entries should be longer, almost all the text should fit there.
- [ ] NEWS: The image should be a carrousel containing all the images inside the new. When clicked, it will zoom in instead of redirecting to the new's page.
