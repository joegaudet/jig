# @jig-ts/vite

The Vite plugin for [Jig](https://ember-workbench.dev/jig/).

```js
// vite.config.mjs
import { jig } from '@jig-ts/vite'

export default defineConfig({
  plugins: [jig(), classicEmberSupport(), ember(), babel({ babelHelpers: 'runtime', extensions })],
})
```

- `vite` serves the app's `jig/index.html` page at `/jig/`.
- `JIG_BUILD=1 vite build` makes a static site in `dist-jig/` that runs from any folder.
- `*.docs.md` pages and `*.story.md` stories compile to Ember templates. A docs page can use
  components, `<Story @name="UI/Button" />` and `live` fences. A markdown story has its
  controls in the front matter and its template in a `gts` fence. See the guide page
  "Markdown pages and stories".
- The Source panel and the docs pages show code with colours. The plugin highlights each story
  file and each fence with [Shiki](https://shiki.style/) in Node, so the browser gets HTML and
  no highlighter. The shell styles set the colours (`--jig-code-*`, see the guide page "Themes
  and translation").
