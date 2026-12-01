import compatModules from '@embroider/virtual/compat-modules'
import { startJig } from '@jig-ts/ember'
import { harnessed } from '@jig-ts/harnessed'
import App from 'test-app/app'
import config from 'test-app/config/environment'

void startJig({
  App,
  config,
  modules: compatModules,
  stories: import.meta.glob('../app/**/*.story.{gts,md}', { eager: true }),
  docs: import.meta.glob('../app/**/*.docs.md', { eager: true }),
  block: [/^\/api\//],
  start: 'Guide/Install',
  plugins: [harnessed()],
  routes() {
    this.route('about')
  },
})
