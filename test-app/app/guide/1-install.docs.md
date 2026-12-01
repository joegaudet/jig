---
title: Guide/Install
order: 1
---

Jig runs in an Ember app on **Embroider and Vite** (Ember 6 or later). In the app's folder:

```bash
npx @jig-ts/cli init
pnpm install
pnpm jig          # the dev server, at /jig/
```

`jig init` adds these parts. It changes nothing that is there, so you can run it again.

| Part                            | What it is                                                                |
| ------------------------------- | ------------------------------------------------------------------------- |
| `jig/index.html`                | The Jig page. The shell and the canvas both use it.                       |
| `jig/main.ts`                   | Its entry, outside `app/`, so that the app does not load it.              |
| `jig()` in `vite.config`        | Serves `/jig/`, makes the static build, removes stories from the app.     |
| `app/stories/welcome.story.gts` | A first story.                                                            |
| `pnpm build:jig`                | A static site in `dist-jig/`. It runs from any folder of any static host. |

## Options of `startJig`

In `jig/main.ts`: `block` (requests that a story must not send), `plugins` (for example
`harnessed()`), `setup` and `decorators` for every story, `docs` (the `*.docs.md` files),
`viewports`, `backgrounds`, `themes`, `title` and `messages`.
