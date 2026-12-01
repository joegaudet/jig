import { LinkTo } from '@ember/routing'

export const story = { name: 'UI/Link' }

export const template = <template>
  <p>A link to an app route renders, and goes nowhere: <LinkTo @route="about">About</LinkTo></p>
</template>
