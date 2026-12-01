import type { TOC } from '@ember/component/template-only'
import { on } from '@ember/modifier'
import type { TrafficLight } from 'test-app/machines/traffic-light'

const send = (light: TrafficLight, event: 'next' | 'halt') => () => light[event]()
const value = (light: TrafficLight) => String(light.state.value)

const TrafficLightView: TOC<{ Args: { light: TrafficLight } }> = <template>
  <div data-testid="traffic-light">
    <p role="status">The light is {{value @light}}.</p>
    <button type="button" {{on "click" (send @light "next")}}>Next</button>
    <button type="button" {{on "click" (send @light "halt")}}>Halt</button>
  </div>
</template>

export default TrafficLightView
