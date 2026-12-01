import Component from '@glimmer/component'
import { service } from '@ember/service'
import type SessionService from 'test-app/services/session'

/** Reads a service, so that a story must mock it. */
export default class Greeting extends Component {
  @service declare session: SessionService

  <template>
    <p data-testid="greeting">
      {{#if this.session.user}}Hello, {{this.session.user.name}}.{{else}}You are signed out.{{/if}}
    </p>
  </template>
}
