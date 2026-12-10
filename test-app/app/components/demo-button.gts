import type { TOC } from '@ember/component/template-only'
import { on } from '@ember/modifier'
import { asButton } from '@ember-joinery/ember/components/button'

interface Signature {
  Element: HTMLButtonElement
  Args: { size?: 'sm' | 'md' | 'lg'; onClick?: (event: MouseEvent) => void }
  Blocks: { default: [] }
}

const noop = () => {}
const or = <T,>(a: T | undefined, b: T) => a ?? b
/** Joinery's size names: `md`, and any size that Joinery does not have, is `default`. */
const joinerySize = (size: string | undefined) => (size === 'sm' || size === 'lg' ? size : 'default')

/**
 * Joinery's button, with the default variant. Joinery's `asButton` gives the element the
 * classes and attributes of its `Button`; the element stays a `<button>` for the signature.
 */
const DemoButton: TOC<Signature> = <template>
  <button
    type="button"
    class="demo-button"
    {{asButton size=(joinerySize @size)}}
    ...attributes
    {{on "click" (or @onClick noop)}}
  >
    {{yield}}
  </button>
</template>

export default DemoButton
