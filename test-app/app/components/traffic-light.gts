import type { TOC } from '@ember/component/template-only'
import { on } from '@ember/modifier'
import type { TrafficLight } from 'test-app/machines/traffic-light'

const send = (light: TrafficLight, event: 'next' | 'halt') => () => light[event]()
const value = (light: TrafficLight) => String(light.state.value)

const TrafficLightView: TOC<{ Args: { light: TrafficLight } }> = <template>
  {{! A Joinery card, with Joinery's default and outline buttons. }}
  <div data-testid="traffic-light" class="traffic-light jn-card group/card" data-slot="card" data-size="sm">
    <div class="jn-card-content" data-slot="card-content">
      <p role="status">The light is <strong>{{value @light}}</strong>.</p>
    </div>
    <div class="jn-card-footer" data-slot="card-footer">
      <button
        type="button"
        class="jn-button group/button jn-button-variant-default jn-button-size-default"
        data-slot="button"
        data-variant="default"
        data-size="default"
        {{on "click" (send @light "next")}}
      >Next</button>
      <button
        type="button"
        class="jn-button group/button jn-button-variant-outline jn-button-size-default"
        data-slot="button"
        data-variant="outline"
        data-size="default"
        {{on "click" (send @light "halt")}}
      >Halt</button>
    </div>
  </div>
</template>

export default TrafficLightView
