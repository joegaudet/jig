import { defineConfig } from 'vite'
import { extensions, classicEmberSupport, ember } from '@embroider/vite'
import { babel } from '@rollup/plugin-babel'
import { jig } from '@jig-ts/vite'

export default defineConfig({
  plugins: [jig(), classicEmberSupport(), ember(), babel({ babelHelpers: 'runtime', extensions })],
})
