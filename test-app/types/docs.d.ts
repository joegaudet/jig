declare module '*.docs.md' {
  export const title: string
  export const order: number | undefined
  const html: string
  export default html
}
