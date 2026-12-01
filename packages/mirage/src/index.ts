import { MOCK_SYSTEM, type StorySetup } from '@jig-ts/core'

/** The part of a Mirage server that the setup uses. */
interface Server {
  shutdown(): void
}

/**
 * A story setup with a Mirage server: it starts before the story renders and shuts down when
 * the story goes. `makeServer` is the app's own Mirage config, or one for the story.
 *
 *     setup: mirage(() =>
 *       createServer({ environment: 'test', routes() { this.get('/api/people', () => people) } }),
 *     )
 */
export function mirage(makeServer: () => Server): StorySetup {
  const setup: StorySetup = () => {
    const server = makeServer()
    return () => server.shutdown()
  }
  return Object.assign(setup, { [MOCK_SYSTEM]: 'mirage' })
}
