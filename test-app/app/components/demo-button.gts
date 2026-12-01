import type { TOC } from '@ember/component/template-only'
import { on } from '@ember/modifier'

interface Signature {
  Element: HTMLButtonElement
  Args: { size?: 'sm' | 'md' | 'lg'; onClick?: (event: MouseEvent) => void }
  Blocks: { default: [] }
}

const noop = () => {}
const or = <T,>(a: T | undefined, b: T) => a ?? b
const sizeClass = (size: string | undefined) => (size && size !== 'md' ? `demo-button--${size}` : '')

const DemoButton: TOC<Signature> = <template>
  <button type="button" class="demo-button {{sizeClass @size}}" ...attributes {{on "click" (or @onClick noop)}}>
    {{yield}}
  </button>
</template>

export default DemoButton
