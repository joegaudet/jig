import type { TOC } from '@ember/component/template-only'
import { on } from '@ember/modifier'

interface Signature {
  Element: HTMLButtonElement
  Args: { size?: 'sm' | 'md' | 'lg'; onClick?: (event: MouseEvent) => void }
  Blocks: { default: [] }
}

const noop = () => {}
const or = <T,>(a: T | undefined, b: T) => a ?? b
/** Joinery's size names: `md`, and any size that Joinery does not have, is `default`. */
const joinerySize = (size: string | undefined) => (size === 'sm' || size === 'lg' ? size : 'default')

/** The markup of Joinery's button, with the default variant. */
const DemoButton: TOC<Signature> = <template>
  <button
    type="button"
    class="demo-button jn-button group/button jn-button-variant-default jn-button-size-{{joinerySize @size}}"
    data-slot="button"
    data-variant="default"
    data-size={{joinerySize @size}}
    ...attributes
    {{on "click" (or @onClick noop)}}
  >
    {{yield}}
  </button>
</template>

export default DemoButton
