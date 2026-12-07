# @jig-ts/cli

Adds [Jig](https://ember-workbench.dev/jig/) to an Ember app on Embroider and Vite.

```bash
npx @jig-ts/cli init
```

It writes `jig/index.html` (the Jig page), `jig/main.ts` (its entry, outside `app/`), and a
first story in `app/stories/`. It adds `jig()` to the Vite plugins, the `@jig-ts/ember` and
`@jig-ts/vite` dependencies, and two scripts: `npm run jig` (the dev server at `/jig/`) and
`npm run build:jig` (a static site in `dist-jig/`). It changes nothing that is there, so it
is safe to run again.
