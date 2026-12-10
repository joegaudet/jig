import type { TOC } from '@ember/component/template-only'
import { on } from '@ember/modifier'
import Button from '@ember-joinery/ember/components/button'
import Card from '@ember-joinery/ember/components/card'
import type { TrafficLight } from 'test-app/machines/traffic-light'

const send = (light: TrafficLight, event: 'next' | 'halt') => () => light[event]()
const value = (light: TrafficLight) => String(light.state.value)

const TrafficLightView: TOC<{ Args: { light: TrafficLight } }> = <template>
  {{! A Joinery card, with Joinery's default and outline buttons. }}
  <Card @size="sm" data-testid="traffic-light" class="traffic-light" as |card|>
    <card.Content>
      <p role="status">The light is <strong>{{value @light}}</strong>.</p>
    </card.Content>
    <card.Footer>
      <Button type="button" {{on "click" (send @light "next")}}>Next</Button>
      <Button @variant="outline" type="button" {{on "click" (send @light "halt")}}>Halt</Button>
    </card.Footer>
  </Card>
</template>

export default TrafficLightView
