# Contributing

pnpm workspace, Node >= 22.12. Packages import each other's **built** output, so run
`pnpm build` after you change a package and before you test a package that depends on it.

## The gate

Run all of these before you push. CI runs the same.

```bash
pnpm install
pnpm format:check
pnpm build
pnpm lint
pnpm typecheck
pnpm test
pnpm test:ember   # QUnit in headless Chrome, through test-app/
pnpm test:e2e     # the static build of test-app's stories, in Chromium (Playwright)
```

## Layout

- `packages/core` has no Ember: story types, controls, the registry, the channel protocol and
  the shell machine. Its tests run in Vitest.
- `packages/ember` is a v2 addon built with `@embroider/addon-dev`: the shell and the canvas.
- `packages/vite` is the Vite plugin: the `/jig/` page in dev and the static build.
- `test-app/` is an Ember app with stories. It hosts the QUnit suites.

## One page, two modes

An app has one `jig/index.html` page, with its entry `jig/main.ts` outside `app/`. Without a query it starts the **shell**. The shell puts the
same page in an iframe with `?jig-canvas`, and that copy starts the **canvas**: the host
app's modules without its routes, plus the story. The two sides exchange only messages
(`packages/core/src/channel.ts`).

## The website

`docs/site` is the landing page. `pnpm site:build` makes the guide (a Jig static build of
`test-app`'s stories) in `docs/site/guide`. `pages.yml` deploys both to
https://joegaudet.com/jig/. It also writes the skillsaw knowledge base (`docs/prd/` and
`docs/index.html`, see CLAUDE.md, "Plans and decisions") as one bundle to `docs/` of the site, at
https://joegaudet.com/jig/docs/index.html. An old page address opens the page in its viewer.

To preview it as Pages serves it:

```bash
pnpm build && pnpm site:build
rm -rf _site && cp -R docs/site _site
npx @skillsaw/cli@0.5 publish tree --assets files --out _site/docs
python3 -m http.server 8767 --directory _site   # http://localhost:8767/
```

## Releasing

A release starts with a tag. Nothing publishes on merge.

1. A PR that changes a published package has a changeset (`pnpm changeset`).
2. Merge the "chore: version packages" PR.
3. Tag the merge commit with the new version and push the tag.

`release.yml` publishes what is not on npm through `scripts/publish.mjs` (OIDC trusted
publishing, no `NPM_TOKEN`), then makes the GitHub release. A new package cannot publish
through OIDC the first time: `bootstrap-publish.yml` has the steps for its first release.
