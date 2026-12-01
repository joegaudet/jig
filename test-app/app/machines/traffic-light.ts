import { Machine, State, transition } from '@switchyard-ts/core'

export class Light extends State {
  declare private readonly brand: never
  static Red = Light.of('red')
  static Green = Light.of('green')
  static Yellow = Light.of('yellow')
}

/** A traffic light: `next` goes round, `halt` goes to red from green or yellow. */
export class TrafficLight extends Machine<Light> {
  @transition({ from: Light.Red, to: Light.Green })
  @transition({ from: Light.Green, to: Light.Yellow })
  @transition({ from: Light.Yellow, to: Light.Red })
  next() {}

  @transition({ from: [Light.Green, Light.Yellow], to: Light.Red })
  halt() {}
}
