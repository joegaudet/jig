# @jig-ts/vite

The Vite plugin for [Jig](https://joegaudet.com/jig/).

```js
// vite.config.mjs
import { jig } from '@jig-ts/vite'

export default defineConfig({
  plugins: [jig(), classicEmberSupport(), ember(), babel({ babelHelpers: 'runtime', extensions })],
})
```

- `vite` serves the app's `jig/index.html` page at `/jig/`.
- `JIG_BUILD=1 vite build` makes a static site in `dist-jig/` that runs from any folder.
