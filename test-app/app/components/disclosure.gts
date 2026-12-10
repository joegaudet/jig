import type { TOC } from '@ember/component/template-only'
import Accordion from '@ember-joinery/ember/components/accordion'

interface Signature {
  Args: { title: string }
  Blocks: { default: [] }
}

/** A title that shows and hides its content: a Joinery accordion with one item. */
const Disclosure: TOC<Signature> = <template>
  <Accordion @type="single" @collapsible={{true}} data-testid="disclosure" class="disclosure" as |accordion|>
    <accordion.Item @value="content" as |item|>
      <item.Trigger>{{@title}}</item.Trigger>
      <item.Content>{{yield}}</item.Content>
    </accordion.Item>
  </Accordion>
</template>

export default Disclosure
