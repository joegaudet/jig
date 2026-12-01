/**
 * `<jig-showcase src story args title>`: a frame with one Jig story in showcase mode. The
 * story's play function runs in a loop, with a caption and a cursor.
 */
export class JigShowcase extends HTMLElement {
  static observedAttributes = ['src', 'story', 'args', 'title']

  #frame: HTMLIFrameElement | null = null

  connectedCallback(): void {
    if (!this.#frame) {
      this.#frame = document.createElement('iframe')
      this.#frame.loading = 'lazy'
      // A host with no height still shows the story: 240px is the least.
      this.#frame.style.cssText =
        'display: block; width: 100%; height: 100%; min-height: 240px; border: 0;'
      if (!this.style.display) this.style.display = 'block'
      this.append(this.#frame)
    }
    this.#update()
  }

  attributeChangedCallback(): void {
    this.#update()
  }

  /** The URL of the story's canvas page, in showcase mode. */
  get frameUrl(): string {
    const src = this.getAttribute('src') ?? './'
    const query = new URLSearchParams({ story: this.getAttribute('story') ?? '' })
    const args = this.getAttribute('args')
    if (args) query.set('args', args)
    const base = src.split('#')[0]!.split('?')[0]!
    return `${base}?jig-canvas&showcase&${query}`
  }

  #update(): void {
    if (!this.#frame) return
    this.#frame.title = this.getAttribute('title') ?? this.getAttribute('story') ?? 'Jig story'
    if (this.#frame.getAttribute('src') !== this.frameUrl) this.#frame.src = this.frameUrl
  }
}

if (!customElements.get('jig-showcase')) customElements.define('jig-showcase', JigShowcase)
