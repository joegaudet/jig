# Jig: plan

Jig is a component workshop for Ember apps: Storybook, but only for Ember. An app writes
`*.story.gts` files. Jig shows them in a shell with a sidebar, an isolated canvas, controls,
panels and docs pages. The same stories run as tests and as screenshots.

A jig holds one part while you work on it. That is the job of this tool.

- Repo: `joegaudet/jig` (new), in `~/dev/jig`. Site: `https://joegaudet.com/jig/`.
- npm scope: `@jig-ts/*`. The packages `@jig-ts/core` and `@jig-ts/ember` are free on npm
  (checked 2026-11-30). The scope itself is not confirmed free; see Risks.
- Baseline: Ember 6+, Embroider + Vite, `.gts`. No classic build.

## Examples that this plan follows

| Example               | Where                                                                                                  | What Jig takes from it                                                                                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Casefleet stories app | `casefleet/frontend/app/stories`, `app/components/stories`, `vite-plugins/`, `vite.stories.config.mts` | The design: story format, controls, actions log, service mocks, story server, network guard, static build, showcase player. Ideas only. No code is copied and Casefleet does not change. |
| Switchyard            | `~/dev/switchyard`                                                                                     | The repo template (pnpm workspace, changesets, `ci.yml`, `pages.yml`, `release.yml`, `docs/site`), and the library for all shell state.                                                  |
| Formwright, Joinery   | `~/dev/sy-formwright`, `~/dev/sy-joinery`                                                              | Site layout and type (`docs/site/index.html`, `site.css`, logo, social card). Joinery builds the shell UI. Formwright builds the controls form.                                          |
| harnessed             | `~/dev/harnessed`, `packages/storybook`                                                                | The shape of a story-tool adapter. Jig gets the same kind of adapter.                                                                                                                    |

## Decisions (from the 30-question intake, 2026-11-30)

**Product**

1. Name: **Jig**.
2. Scope: the full Storybook shape. Sidebar, canvas, panels, toolbar tools, docs pages,
   interaction tests.
3. Delivery: a v2 addon plus a Vite plugin. The plugin serves `/stories/` in dev and makes a
   static build with hash URLs.
4. Build support: Embroider + Vite only.
5. Story format: the Casefleet format. One `*.story.gts` file exports `story` (name, props,
   actions, mocks, `play`) and one `template`. The `/` in `story.name` makes the tree.
6. Controls: declared and typed (`createStoryProps(controls)`). No signature inference.
7. Isolation: the story renders in an iframe. The shell and the story talk through a typed
   message channel.
8. Panels and tools, all in the first release line: Controls, Actions, Viewport, Theme,
   Backgrounds, A11y (axe-core), Interactions, Source.
9. Addon API: internal registry only. It becomes public after it is stable.
10. Docs: each component gets an automatic page (all its stories, a controls table). An
    optional `.md` file next to the stories adds prose.

**harnessed**

11. A story's `play` function drives the component through its harness. The Interactions panel
    shows each harness call as a step.
12. Jig ships harnesses for its own shell: select a story, set a control, read the actions
    log. Tests drive stories through the controls.
13. Stories run as tests in the app's QUnit/testem run. `@jig-ts/test` makes one test for each
    story from the same glob.
14. A component harness can declare the states it can reach. Jig offers them as controls.

**Data and mocks**

15. Core: generic decorators, `serviceMocks`, and a network guard that blocks real requests.
16. Optional packages for Mirage, MSW and WarpDrive models.

**Switchyard**

17. All shell state is Switchyard machines: one root machine with parallel regions.
18. A Machines panel shows the live statechart of a machine that the story registers, and
    sends events to it. First release line.

**Shell and brand**

19. Shell UI: Joinery for layout, tree, tabs and resizable panes. Formwright for the controls.
20. The shell has light and dark themes through CSS variables. An app can set brand colours.
21. Shell strings are translatable. The site has an accessibility page.
22. Brand: sibling layout and type. Proposed accent: blueprint blue `#0284c7` with the family
    amber `#f59e0b` (no sibling uses blue). Proposed logo: a simple SVG clamp. Joe approves
    both in Phase 0.

**Site**

23. Landing page (static, as `docs/site` in the siblings): a live embedded Jig in the hero,
    feature sections with code, a comparison with Storybook for Ember apps, sibling links,
    logo, favicon and social card.
24. Guide: Jig documents Jig. The guide is a Jig static build of Jig's own stories and
    markdown pages, at `/jig/guide/`. There is no separate `docs-app`.
25. `joegaudet.github.io`: add a Jig card to "Open source" in `index.html`, on a new branch
    from `main`. `~/dev/joegaudet.com` stays as it is.

**Other packages**

26. `@jig-ts/snapshot`: a `jig snapshot` command that takes and compares a screenshot of each
    story with Playwright.
27. `@jig-ts/showcase`: a story with a `play` function runs as an embedded, self-playing demo.
28. `@jig-ts/skills` (agent skill for story authors) and `@jig-ts/cli` (`init` scaffold).

**Process**

29. Order: usable core first. Each phase is one PR, keeps `main` green, and is releasable.
    Publish `0.1.0` after Phase 1 with the `oss-release` script, then one 0.x for each phase.
30. First real user: the Joinery components. Casefleet is an example only.

## Target layout

```
jig/
  packages/
    core/          story types, registry, controls, channel protocol. No Ember.
    ember/         shell, canvas, panels, machines, themes, i18n
    vite/          dev middleware for /stories/, static build, story glob, source extraction
    harnessed/     play-function steps, shell harnesses, controls from a harness
    test/          one QUnit test for each story
    mirage/  msw/  warp-drive/     data adapters
    snapshot/      Playwright screenshots and compare
    showcase/      self-playing story player
    cli/           `jig init`, `jig snapshot`
    skills/        authoring skill for coding agents
  test-app/        Ember app with stories; hosts the test suites
  docs/site/       landing page, site.css, logo, social card; guide/ is a build output
  stories/         Jig's own stories and markdown: the guide source
```

The dependency direction is one way: `core` ← `ember` ← adapters. `vite` uses only `core`.

## Shell machine (Switchyard)

One root machine, parallel regions. Each region is a class with real-enums states.

| Region     | States                                                                             | Notes                                                                                    |
| ---------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Navigation | `Idle`, `Filtering`                                                                | Selected story, tree open state, keyboard moves. Syncs with the URL.                     |
| Story      | `Empty`, `Loading`, `Mocking`, `Rendering`, `Ready`, `Playing`, `Played`, `Failed` | `Loading` invokes the story import. `Playing` invokes the `play` actor.                  |
| Channel    | `Disconnected`, `Handshake`, `Connected`                                           | The iframe link. Controls and events queue until `Connected`.                            |
| Panels     | `Collapsed`, `Open` with a history state for the active tab                        | Size and tab persist in `localStorage`.                                                  |
| Toolbar    | parallel: Viewport, Theme, Background                                              | Each sends one message to the canvas.                                                    |
| A11y       | `Idle`, `Running`, `Done`, `Failed`                                                | Runs again when the story reaches `Ready` or a control changes (with `@after` debounce). |

The canvas side runs a small second machine (`Waiting`, `Mounted`, `Errored`) in the iframe.
`@switchyard-ts/test` model paths give the shell tests. The Machines panel uses
`@switchyard-ts/graph`, and Jig's own root machine is one of the guide stories.

## Phases (one PR each; main stays green)

Each phase follows the TDD rule: write the test, see it red, then implement. Each phase ends
with the repo gates (lint, types, tests) green and a changeset.

### Phase 0: Scaffold and brand

Copy the Switchyard template: workspace, `tsconfig`, eslint, vitest, changesets, `ci.yml`,
`CLAUDE.md`, `CONTRIBUTING.md`, `LICENSE`. Add the logo, favicon and accent tokens.
**Stop for approval** of the colour and logo. Confirm the `@jig-ts` npm scope and create the
GitHub repo (Joe does both, or approves them).

### Phase 1: Usable core → 0.1.0

`core`, `ember`, `vite`, `test-app`.

- Story module type, registry from `import.meta.glob`, tree from `story.name`, word filter.
- `createStoryProps` with string, number, boolean, select and date controls.
  `createStoryActions` with a log.
- The root machine with the Navigation, Story, Channel and Panels regions.
- The iframe canvas and the channel protocol (story id, control values, action events,
  errors). Control changes update the story without a remount.
- The shell: Joinery tree, resizable panes and tabs; Formwright controls form.
- Controls and Actions panels. Arrow-key story selection. Deep links for story and controls.
- Vite plugin: `/stories/` in dev, `jig build` static site with hash URLs.
- Decorators, `serviceMocks` and the network guard.

Done when the test-app shows ten stories, the static build opens from a file server in a
sub-folder, and the machine model-path tests pass.

### Phase 2: Toolbar and themeable shell

Viewport, Theme and Background tools. Light and dark shell themes, brand colour variables,
translatable shell strings (same approach as the sibling `i18n` branches).

### Phase 3: harnessed, part 1 — play, Interactions, shell harnesses

`harnessed`. A `play` function receives the harness environment for the canvas. Each harness
call is a step with state (`pending`, `passed`, `failed`). The Interactions panel shows the
steps and can run them again. Shell harnesses: `JigHarness`, `ControlHarness`,
`ActionsLogHarness`, `SidebarHarness`.

### Phase 4: harnessed, part 2 — stories as tests, controls from a harness

`test`: `jigStoryTests(import.meta.glob(...))` makes a QUnit module with one test for each
story: render, wait for settled, run `play`, fail on a thrown error or a blocked request.
Controls from a harness: a static declaration of reachable states on the harness becomes a
control group, and a change calls the harness method.

### Phase 5: A11y and Source panels

axe-core in the canvas, results in the shell, a link from each violation to the element. The
Vite plugin extracts each story's `template` source for the Source panel and the docs pages.

### Phase 6: Docs pages

One automatic page for each component folder: every story inline, a controls table, source.
A `.md` file next to the stories adds prose. Markdown renders at build time.

### Phase 7: Data adapters

`mirage` (a story server, as in Casefleet `createStoryServer`), `msw`, and `warp-drive`
(`createStoryModels` for a store). Each is optional and has its own tests.

### Phase 8: Machines panel

A story registers a machine. The panel shows its live statechart and current state, lists
the events that are valid now, and sends them.

### Phase 9: Snapshot and showcase

`snapshot`: the static build writes `stories.json`. `jig snapshot` opens each story URL in
Playwright, saves a PNG, and compares it with the baseline. `showcase`: a player that mounts
one story, runs its `play` in a loop with a visible cursor, and embeds in any page.

### Phase 10: CLI and skill

`jig init` adds the Vite plugin, the stories page and a first story to an app. `skills`
teaches a coding agent the story format, controls, mocks, `play` and the test hook.

### Phase 11: Joinery stories

In `ember-joinery` (its own PR): stories for the Joinery components, built with Jig and
served under `joegaudet.com/ember-joinery/`. Fix what this real use shows in Jig first.

### Phase 12: Site and personal page

- `docs/site/index.html`: hero with a live Jig (the showcase player on Joinery stories),
  feature sections with code, Storybook comparison table, sibling links, social card.
- `/jig/guide/`: the Jig static build of `stories/`, including the accessibility page.
- `pages.yml` deploys both. Add sibling links to Jig in the other repos' sites.
- `joegaudet.github.io`: the Jig card (Docs, GitHub, npm) on a new branch from `main`.

The landing page comes last because its live demo needs Phases 9 and 11. A plain landing page
without the demo can go live after Phase 1 if an earlier public page is wanted.

### Phase 13: harnessed mocks (built, 2026-12-01)

**Goal.** A story declares the backend that it needs with `@harnessed-ts/mock`, the same
handlers that the app's harnessed tests use under Playwright, Cypress or QUnit. A story mock
and a test mock are then one definition.

**Where.** In `@jig-ts/harnessed`, as the subpath `@jig-ts/harnessed/mock`, the same shape as
`@harnessed-ts/storybook/mock`. `@harnessed-ts/mock` and `@mswjs/interceptors` are optional
peers, so an app without mocks does not install them.

**Story API.**

```ts
import { harnessedMocks } from '@jig-ts/harnessed/mock' // jig/main.ts: plugins: [harnessed(), harnessedMocks()]

export const story = {
  name: 'App/User card/Not found',
  mocks: [UsersApi, http.get('/api/users/:id', () => notFound())], // handlers, API harnesses, MSW handlers
  mockOptions: { latency: 200 },
  play: async ({ harness, mocks }) => {
    await harness.reload()
    expect(mocks.lastCall('GET /api/users/:id')).toBeTruthy()
  },
}
```

- `mocks` takes everything that `api.use()` takes: route handlers, `ApiHarness` classes, MSW
  handlers and HAR recordings. A docs folder or `startJig({ mocks })` can give mocks to every
  story under it, and a story's own mocks come after them, so they win.
- A harness or a page with `get mocks()` gives its backend to each story that uses it.

**How it works.**

1. The Canvas machine already has a `mocking` phase. The plugin's `canvas` hook calls
   `mock(env, options)` and `await api.use(...mocks)` in that phase, before the story renders.
   When the story changes, it calls `resetMocks()`.
2. The network guard stays. A request that no handler answers is "unhandled" in harnessed and
   "blocked" in Jig. The plugin maps `onUnhandled` to the guard, so the story fails with the
   blocked-request alert and story tests fail as they do today.
3. `play` receives `mocks` (the `ApiMock`) to override a route, `waitFor` a request, or assert
   on calls. `jigStoryTests` gets the same context.
4. **A Network panel** (a `JigPlugin` panel) lists each request of the story: method, path,
   status, the handler that answered, and the time. A blocked request is red. It is the
   network form of the Actions log.
5. **Scenarios as controls.** A story can name sets of mocks:
   `scenarios: { loaded: [UsersApi], empty: [...], error: [http.get(..., () => serverError())] }`.
   The plugin adds a `mockScenario` select control, like the harness-state control of Phase 4.
   A change resets the mocks, installs the chosen set, and renders the story again.
   `latency` and `offline` are boolean and number controls in the same group.

**Relation to Phase 7.** `@jig-ts/msw` and `@jig-ts/mirage` stay. `@harnessed-ts/mock` can
also run MSW handlers (`api.useMsw`) and a Mirage server, so the guide recommends harnessed mocks
when an app already uses harnessed. One story uses one mock system; the plugin fails the story
with a clear message if a story has both `mocks` and an `msw(...)` or `mirage(...)` setup.

**Tests (TDD).**

- Unit tests for the scenario control and the option mapping.
- QUnit tests in test-app for these cases: a story whose mock answers; a story with an
  unhandled request that fails; `play` that asserts on `mocks.calls`; and a scenario change
  that installs other handlers.
- A browser test that the Network panel lists a request and that the scenario control changes
  the story.
- A guide page, "Mock the backend with harnessed", and a section in the `jig` skill.

**Open items (resolved 2026-12-01).**

- The iframe: confirmed. The canvas is the same page in an iframe, so it loads its own copy of
  every module. The in-page transport patches `globalThis` of the module that installs it, and
  only the canvas runner installs. The e2e test checks that the shell's `fetch` stays native
  while a mocked story is on the stage.
- The version: `@harnessed-ts/mock` 0.10.0 (not 0.8.x) has `resetMocks` and `useMsw`. The
  peer range is `^0.10.0`. Its in-page transport imports `@mswjs/interceptors/XMLHttpRequest/web`,
  which starts in `@mswjs/interceptors` 0.45, so that peer range is `>=0.45.0`.
- WebSocket mocks (`api.ws`): not in this phase. The in-page transport supports them, so a
  `play` function can call `mocks.ws(...)` already, but Jig does not document or test it.

## Risks and open items

- **npm scope.** The packages are free, but the `@jig-ts` org check gave no clear answer.
  Create the org before Phase 1. Fallback: `ember-jig` and `@ember-jig/*` (`ember-jig` is free).
- **Iframe and Embroider.** The canvas is a second HTML entry that boots the host app's
  modules without its routes. Casefleet does this in one document. Two entries in dev and in
  the static build is the largest unknown. Prove it first in Phase 1, before the shell UI.
- **Joinery and Formwright as dependencies.** An app that installs Jig also installs both.
  The shell runs outside the iframe, so their CSS does not touch the story. Check version
  conflicts when the host app uses a different Joinery version.
- **Scope size.** Twelve phases is large. Phases 7 to 10 are independent of each other and
  can change order or wait.
- **Controls from a harness** has no example in Casefleet or Storybook. Design it with a
  short spike in Phase 4 before the API is fixed.
- **harnessed Storybook package.** `@harnessed-ts/storybook` exists. Decide in Phase 3 if the
  Jig adapter lives in the Jig repo (this plan) or in the harnessed repo.
- **Release secrets.** As with Switchyard, add `release.yml` only when the app secrets and
  trusted publishing are set, so that `main` stays green.

## Changes during the build

Decisions that the work changed. Each has the reason.

- **Shell UI without Joinery (decision 19).** `@ember-joinery/*` is not on npm, so Jig cannot
  install it in CI. The shell has small components of its own (tree, tabs, a resize handle).
  Formwright builds the controls form, as planned. Change to Joinery when its 1.0.0 is on npm.
- **One page, two modes (decision 7, risk "Iframe and Embroider").** There is no second HTML
  entry. The app has one page, `jig/index.html`. Without a query it is the shell; the shell
  loads the same page in the iframe with `?jig-canvas`, and that copy is the canvas. The
  static build and the dev server need nothing special for the iframe.
- **The Jig entry is outside `app/`.** Embroider puts every file under `app/` in the app's
  module map, so an entry there starts Jig in the app and in the test page. The entry is
  `jig/main.ts`. Story files can stay under `app/`: the Vite plugin removes them from the
  app's module map, and only the Jig page loads them.
- **The shell is not an Ember app.** It is one component tree from `renderComponent`, with a
  plain `ShellController`. It needs no router: the controller reads and writes
  `#/story/<name>?args=<json>`.
- **The story lifecycle runs in the canvas.** The plan gave the canvas a three-state machine
  and the shell the lifecycle. The work is in the canvas, so the `Canvas` machine
  (`packages/core/src/stage.ts`) has the phases and their `@invoke` work, and the shell's
  `story` region follows its reports.
- **Toolbar values are context, not states.** A viewport or a theme is a value from a list
  that the app can change, so the `Shell` machine holds them in `globals`.
- **Stories load with an eager glob**, as in Casefleet. The `Loading` phase removes the story
  before and finds the new one.
- **`serviceMocks` is a setup function.** `setup: mockServices(...)` uses the same hook that
  the Mirage, MSW and WarpDrive adapters use.
- **Switchyard 0.5 workaround.** In a machine with regions, a `@transition()` with no `from`
  (and `reenter` on a transition with no `from`) puts the first state of other regions in the
  configuration a second time. Each event of `Shell` names its region and source states. The
  test "has one active state in each region" guards this. Report it to Switchyard.
- **Phase order after Phase 4: 5, 6, 9, 12, 8, 7, 10, then 11.** The landing page demo uses
  test-app stories ("Jig documents Jig"), not Joinery stories, so the site depends on Phase 9
  only. Phase 11 changes another repo and needs Joinery on npm, so it is last.
- **Harness names in step labels.** A production build shortens class names, so a step label
  names a harness by a static `displayName`, else by the test id of its host:
  `counter.add(2)`.
- **The GitHub setup** is `~/dev/setup-jig.sh`. It copies switchyard's settings, turns on
  Pages, and opens the joegaudet.github.io PR. It publishes nothing.
- **Accent for text: `#0369a1`.** The A11y panel found that white text on `#0284c7` has a
  contrast of about 4.1:1, below the 4.5:1 minimum. The shell and the demo app use
  `#0369a1` (sky-700) where text sits on the accent. The logo keeps `#0284c7`: a graphic
  needs 3:1 only.
- **Phase 11 now covers Formwright too, and both repos.** Each library keeps stories for every
  component in its own `test-app` (`test-app/app/stories/`, page `test-app/jig/`), in a
  `docs/joe/jig-stories` worktree (`~/dev/wt-joinery-jig-stories`,
  `~/dev/wt-formwright-jig-stories`). `pnpm stories:build` builds them into
  `docs/site/stories/`, and Pages publishes them at `/ember-joinery/stories/` and
  `/ember-formwright/stories/`. The Jig landing page links to both ("Examples"), and to the
  Meridian stories at `/meridian/stories/` (Jig 0.2.0 from npm, Ember 6.12 or later). Until the
  first Jig release, the worktrees install Jig from local packs (`~/dev/jig-packs`, an
  `overrides` entry in `pnpm-workspace.yaml`). After the release, replace those entries with
  `^0.1.0` and only then push the branches. The stories are in test-app, not the docs app,
  because the docs app scopes its styles to Kolay previews.
- **Data adapters (Phase 7).** `@jig-ts/msw` runs MSW handlers in the page through
  `@mswjs/interceptors` (`getResponse` from `msw`), so it needs no service worker.
  `@jig-ts/warp-drive` is `storeRecords(...documents)`; its test uses a stand-in store,
  because test-app has no WarpDrive.
- **The guide is `.docs.md` pages in test-app** (`test-app/app/guide/`), built with the stories
  into `/jig/guide/`. A docs file for a folder with no stories is a page of its own, `order:`
  in its front matter sets its place, and `start: 'Guide/Install'` opens it first.
- **Sibling links.** A footer link to Jig waits in a `docs/joe/jig-links` worktree of each of
  harnessed, real-enums, ember-formwright, ember-joinery and switchyard
  (`~/dev/wt-<repo>-jig-links`), and the Jig card waits in `~/dev/wt-site-jig`. All are
  uncommitted; step 6 and step 7 of `~/dev/setup-jig.sh` commit them, push them and open PRs.
- **The shell has the landing page's look (2026-12-01).** Inter, a dark sidebar in the colour
  of the hero with the Jig mark, top-level folders as eyebrows, and 8px corners. The
  `--jig-sidebar-*` tokens set the sidebar. `startJig` adds the Jig mark as the favicon when
  the page has no icon of its own.
- **The shell has a modern look (2026-12-01).** One module of inline icons in the Lucide style
  (`shell/icons.gts`) for the tree, the tools, the panel toggle and the welcome state. The `/`
  key moves the focus to the filter field. The Controls panel shows the Formwright fields as a
  table of names and controls, as Storybook shows the args. New tokens set tints, hover,
  shadow, motion and the sidebar states; every corner comes from `--jig-radius`.
- **Markdown pages are templates, and stories can be markdown (decision 10).** A `*.docs.md`
  page compiles to a template in the format of the Kolay guides: components and Handlebars in
  the text, `<Story @name>` for a live story, `live` fences, and a hidden `imports` fence. A
  `*.story.md` file is a story: its front matter (YAML) holds the name, controls, actions and
  parameters, its `gts` fence is the template, and its text is the story's docs. The Vite
  plugin (`jig:docs`) serves each markdown file under an id that ends in `.md.gts` and loads
  it as generated gts, so Embroider's template tag and Babel compile it with no other change.
  Code is never in a template: each code text is a constant of the module. Jig does not use
  Kolay: `marked` with two small extensions keeps component tags and mustaches out of the
  markdown, and `yaml` reads the front matter.
- **Export a design system (2026-12-01).** `jig-design-system <dist-jig>` in
  `@jig-ts/snapshot` writes a design system in the format of Claude's Design System artifacts
  (`project/`) and a kitchen sink (`kitchen-sink.html`) from a static build. It uses only what a
  build already shows: the sidebar for the stories, the toolbar for the themes, each canvas
  alone for the HTML, the CSS and the custom properties, and the docs pages for the summaries
  and the controls. So it works on builds made with an older Jig, such as the Joinery and
  Formwright stories. A preview is a static rendition, because Jig components are Ember, not
  React. The build does not list the actions of a story, so the export does not have them.
- **The docs page lists actions, and the export reads them (2026-12-01).** This replaces the
  last sentence of the entry above. Each story on a docs page has an "Actions" table (name and
  description) next to its "Controls" table, and `createStoryActions` takes
  `{ descriptions }` as a second argument. A docs page section has
  `data-jig-docs-actions-listed`, so the export can tell an older build. For an older build,
  "Not exported" lists the actions, as before. The cover is now a plan from the tokens
  (`coverPlan`): unequal blocks in the identity colours, without the state colours, a pattern
  that the radius chooses, and a name size that fits 440px. The e2e test gives the Google
  Fonts requests an empty stylesheet, so it does not need the network.
- **Harnessed mocks (Phase 13, 2026-12-01).** The build changed these parts of the plan:
  - The mocks install from a new plugin hook, `setup(story, runner)`. It runs in the mocking
    phase of each story, before the setup functions of the app and the story. The `canvas` hook
    runs once only, so it cannot do the work for each story.
  - `onUnhandled` is a policy of the plugin. It reports the request as `blocked` through the
    runner, and fails it at the network level. The shell shows the alert and a red row, and
    `jigStoryTests` fails the test, also for a URL that `block` does not name. The policy
    makes `resetMocks()` throw in the cleanup, so the cleanup catches that error and logs it:
    the failure belongs to the story that goes, not to the next story.
  - A change of the scenario, latency or offline control shows the story again from the canvas
    (`runner.show`). The shell's `loading` event now comes from any phase and starts a new run.
  - The Network panel is a component of `@jig-ts/ember` (`NetworkPanel`), because tsup in
    `@jig-ts/harnessed` cannot compile a template. `harnessedMocks()` adds it to the shell.
    The time column is the time of the request, as in the Actions log.
  - `@harnessed-ts/dom` already depends on `@harnessed-ts/mock`, so the optional peer saves an
    install of `@mswjs/interceptors` only.
  - `msw(...)` and `mirage(...)` mark their setup functions with `MOCK_SYSTEM`, so that the
    plugin can find a story that mixes mock systems.
  - Not done: mocks for every story under a docs folder. Front matter cannot hold handler
    functions, and `docs.gts` changed on another branch at the same time. `startJig({ mocks })`
    gives mocks to every story for now.
- **One script ships it all (2026-12-01).** `~/dev/ship-jig.sh` runs the gates, the GitHub
  setup (`~/dev/setup-jig.sh`), the first release, then changes the Formwright and Joinery
  story branches from the local packs to the published Jig, and opens their PRs with
  auto-merge. It also opens and releases the Formwright `checkbox-after` fix, and turns on
  auto-merge for the Jig card and the footer links. A story can accept a known axe problem
  (`parameters.a11y.known`); the Joinery `Kbd` story uses it for the upstream contrast that
  Joinery keeps on purpose.
