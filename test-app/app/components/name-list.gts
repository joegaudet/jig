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
    <p data-testid="list-status">{{this.status}}</p>
    <ul data-testid="names">{{#each this.names as |name|}}<li>{{name}}</li>{{/each}}</ul>
  </template>
}
