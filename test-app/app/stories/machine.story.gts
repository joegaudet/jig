import TrafficLightView from 'test-app/components/traffic-light'
import { TrafficLight } from 'test-app/machines/traffic-light'

let light = new TrafficLight()

export const story = {
  name: 'Examples/Machine',
  // A new machine for each render: the story starts at red.
  setup: () => {
    light = new TrafficLight().start()
  },
  // The Machines panel shows these machines, live, and can send their events.
  machines: () => ({ light }),
}

export const template = <template><TrafficLightView @light={{light}} /></template>
