# @jig-ts/vite

## 0.2.1

### Patch Changes

- 50fb403: Publish through OIDC trusted publishing only, with the Ember Workbench release kit. Each version from this release on has npm provenance.

## 0.2.0

No changes in this release.

## 0.1.0

### Minor Changes

- 120f6a9: Docs pages: each folder of stories gets a `Docs` entry with every story, its controls and its
  source. A `*.docs.md` file with `title: <folder>` in its front matter adds prose.
- c3d544d: Guide pages: a `*.docs.md` file for a folder with no stories is a page of its own, and
  `order:` in its front matter sets its place. `start` opens a story when the URL names none.
  Docs pages have their own styles.
- 6e3f486: Markdown pages are templates, and stories can be markdown. A `*.docs.md` page can use
  components and Handlebars, `<Story @name="..." />` to show a live story, and fences marked
  `live` that render their template and show their code. A `*.story.md` file is a story: the
  front matter holds the name, controls, actions and parameters, the first `gts` fence is the
  template, and the text around it is the story's docs.
- 3c32f85: The usable core: `*.story.gts` stories with typed controls and actions, a shell with a
  sidebar, an isolated iframe canvas, Controls and Actions panels, deep links, setup functions
  with `mockServices`, a network guard, and a static build.
