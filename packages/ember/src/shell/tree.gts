import type { TOC } from '@ember/component/template-only'
import { storySlug, type TreeNode } from '@jig-ts/core'
import { tid } from './test-id.ts'

interface TreeSignature {
  Args: {
    nodes: TreeNode[]
    selected: string | null
    hrefFor: (name: string) => string
  }
}

const linkId = (name: string) => `jig-story-${storySlug(name)}`
const isSelected = (node: TreeNode, selected: string | null) => node.path === selected

/** The sidebar tree. Folders are native `<details>`; stories are links. */
const Tree: TOC<TreeSignature> = <template>
  <ul class="jig-tree" role="list">
    {{#each @nodes key="path" as |node|}}
      <li>
        {{#if node.isLeaf}}
          <a
            class="jig-tree__story"
            href={{@hrefFor node.path}}
            aria-current={{if (isSelected node @selected) "page"}}
            data-jig-story-link={{node.path}}
            {{tid (linkId node.path)}}
          >{{node.name}}</a>
        {{else}}
          <details open>
            <summary class="jig-tree__folder">{{node.name}}</summary>
            <Tree @nodes={{node.children}} @selected={{@selected}} @hrefFor={{@hrefFor}} />
          </details>
        {{/if}}
      </li>
    {{/each}}
  </ul>
</template>

export default Tree
