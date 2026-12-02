import type { TOC } from '@ember/component/template-only'
import { storySlug, type TreeNode } from '@jig-ts/core'
import Icon from './icons.gts'
import { tid } from './test-id.ts'

interface TreeSignature {
  Args: {
    nodes: TreeNode[]
    selected: string | null
    hrefFor: (name: string) => string
    /** True for a docs page or a guide page. */
    isDocs: (name: string) => boolean
  }
}

const linkId = (name: string) => `jig-story-${storySlug(name)}`
const isSelected = (node: TreeNode, selected: string | null) => node.path === selected
/** A folder that holds only stories is a component, as in Storybook. */
const isComponent = (node: TreeNode) => node.children.every(child => child.isLeaf)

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
          >
            {{~! No white space: the text of the link is the story name only. ~}}
            {{~#if (@isDocs node.path)~}}
              <Icon @name="docs" class="jig-tree__icon jig-tree__icon--docs" />
            {{~else~}}
              <Icon @name="story" class="jig-tree__icon jig-tree__icon--story" />
            {{~/if~}}
            <span class="jig-tree__label">{{node.name}}</span></a>
        {{else}}
          <details open>
            <summary class="jig-tree__folder">
              <Icon @name="chevron-right" class="jig-tree__chevron" />
              {{#if (isComponent node)}}
                <Icon @name="component" class="jig-tree__icon jig-tree__icon--component" />
              {{else}}
                <Icon @name="folder" class="jig-tree__icon jig-tree__icon--folder" />
              {{/if}}
              <span class="jig-tree__label">{{node.name}}</span>
            </summary>
            <Tree @nodes={{node.children}} @selected={{@selected}} @hrefFor={{@hrefFor}} @isDocs={{@isDocs}} />
          </details>
        {{/if}}
      </li>
    {{/each}}
  </ul>
</template>

export default Tree
