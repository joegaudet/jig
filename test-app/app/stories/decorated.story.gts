import type { TOC } from '@ember/component/template-only'
import DemoButton from 'test-app/components/demo-button'

const Card: TOC<{ Blocks: { default: [] } }> = <template>
  <div data-testid="card" style="padding: 2rem; border: 1px dashed #94a3b8; border-radius: 12px;">
    {{yield}}
  </div>
</template>

export const story = {
  name: 'Examples/Decorated',
  decorators: [Card],
}

export const template = <template><DemoButton>Inside a decorator</DemoButton></template>
