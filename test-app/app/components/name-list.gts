import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { waitForPromise } from '@ember/test-waiters'

interface Signature {
  Args: { url: string }
}

/** Loads `[{ name }]` from a URL and lists the names. */
export default class NameList extends Component<Signature> {
  @tracked names: string[] = []
  @tracked status = 'loading'

  constructor(owner: unknown, args: Signature['Args']) {
    super(owner as never, args)
    void waitForPromise(
      fetch(args.url)
        .then(response => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
        .then((rows: { name: string }[]) => {
          this.names = rows.map(row => row.name)
          this.status = 'loaded'
        })
        .catch((error: Error) => {
          this.status = `failed: ${error.message}`
        }),
    )
  }

  <template>
    {{! A Joinery card: the status is its description, and the names are its content. }}
    <div class="name-list jn-card group/card" data-slot="card" data-size="sm" data-testid="name-list">
      <div class="jn-card-header" data-slot="card-header">
        <div class="jn-card-title" data-slot="card-title">People</div>
        <p class="jn-card-description" data-slot="card-description" data-testid="list-status">{{this.status}}</p>
      </div>
      <ul class="jn-card-content" data-slot="card-content" data-testid="names">
        {{#each this.names as |name|}}<li>{{name}}</li>{{/each}}
      </ul>
    </div>
  </template>
}
