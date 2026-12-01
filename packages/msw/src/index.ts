import { BatchInterceptor } from '@mswjs/interceptors'
import { FetchInterceptor } from '@mswjs/interceptors/fetch'
import { XMLHttpRequestInterceptor } from '@mswjs/interceptors/XMLHttpRequest'
import { getResponse, type RequestHandler } from 'msw'
import { MOCK_SYSTEM, type StorySetup } from '@jig-ts/core'

/**
 * A story setup that answers requests with MSW handlers while the story is on the stage. It
 * runs in the page, so it needs no service worker, and works in a sub-folder and in tests. A
 * request that no handler answers goes on: to the network guard, which blocks it.
 *
 *     setup: msw(http.get('/api/things', () => HttpResponse.json([{ id: 1 }])))
 */
export function msw(...handlers: RequestHandler[]): StorySetup {
  const setup: StorySetup = () => {
    const interceptor = new BatchInterceptor({
      name: 'jig-msw',
      interceptors: [new FetchInterceptor(), new XMLHttpRequestInterceptor()],
    })
    interceptor.on('request', async ({ request, controller }) => {
      const response = await getResponse(handlers, request)
      if (response) controller.respondWith(response)
    })
    interceptor.apply()
    return () => interceptor.dispose()
  }
  return Object.assign(setup, { [MOCK_SYSTEM]: 'msw' })
}
