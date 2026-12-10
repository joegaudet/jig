# @jig-ts/snapshot

Screenshots of every [Jig](https://ember-workbench.dev/jig/) story, compared with a baseline. A
design system for Claude, made from the stories.

```bash
JIG_BUILD=1 vite build                 # the static build, in dist-jig/
npx jig-snapshot dist-jig              # compare; the first run adds the baselines
npx jig-snapshot dist-jig --update     # accept the changes
```

A changed story leaves its baseline as it is and writes the new image and a diff to
`__screenshots__/.new/`. A story opts out with `parameters: { snapshot: { skip: true } }`.
Install `playwright` and its Chromium (`npx playwright install chromium`). Screenshots differ
between operating systems, so take the baselines on the computer that compares them (CI).

## Export a design system

```bash
npx jig-design-system dist-jig                         # writes design-system/
npx jig-design-system dist-jig --out ds --title "Acme UI"
```

The command opens each story's canvas alone, and writes:

- `design-system/project/`: a design system in the format of Claude's Design System artifacts.
  It has `README.md`, `tokens.json` (from the CSS custom properties, one value for each theme),
  `components/bundle.css` (the app's CSS), a static `preview.html` and a `README.md` for each
  story folder, a cover and `design-system.json`. Ask Claude Code to publish the folder as a
  Design System artifact.
- `design-system/kitchen-sink.html`: one page with every story and the CSS in it. It opens from
  the file system.

Each component README lists the controls and the actions of its stories, from the docs pages.
A story that fails and a value that the format does not take are listed under "Not exported"
in the README. A build from an older Jig has docs pages without actions, so its actions are
listed there too. In code: `exportDesignSystem({ dist, out, title })`.
