// Every story of the app as a test: it renders, and its play function passes.
import { harnessed } from '@jig-ts/harnessed'
import { jigStoryTests } from '@jig-ts/test'

jigStoryTests({
  stories: import.meta.glob('../app/**/*.story.{gts,md}', { eager: true }),
  plugins: [harnessed()],
  block: [/^\/api\//],
})
