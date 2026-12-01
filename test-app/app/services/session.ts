import Service from '@ember/service'

/** The signed-in user. A story replaces it with `mockServices`. */
export default class SessionService extends Service {
  user: { name: string } | null = null
}

declare module '@ember/service' {
  interface Registry {
    session: SessionService
  }
}
