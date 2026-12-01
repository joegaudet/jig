# @jig-ts/snapshot

Screenshots of every [Jig](https://joegaudet.com/jig/) story, compared with a baseline.

```bash
JIG_BUILD=1 vite build                 # the static build, in dist-jig/
npx jig-snapshot dist-jig              # compare; the first run adds the baselines
npx jig-snapshot dist-jig --update     # accept the changes
```

A changed story leaves its baseline as it is and writes the new image and a diff to
`__screenshots__/.new/`. A story opts out with `parameters: { snapshot: { skip: true } }`.
Install `playwright` and its Chromium (`npx playwright install chromium`). Screenshots differ
between operating systems, so take the baselines on the computer that compares them (CI).
