export const SRC_IMAGES = [
  '/src-images/pexels-3d-render-1058120333-33441885.jpg',
  '/src-images/pexels-alexandrep-junior-7736151.jpg',
  '/src-images/pexels-emre-bilgic-612391750-30616135.jpg',
  '/src-images/pexels-emre-bilgic-612391750-30616136.jpg',
  '/src-images/pexels-emre-bilgic-612391750-30616137.jpg',
  '/src-images/pexels-frank-cone-140140-4233216.jpg',
  '/src-images/pexels-nerdnonsense-23522811.jpg',
  '/src-images/pexels-nerdnonsense-26607691.jpg',
] as const

let preloaded = false

// Kick off decoding/fetching of every card image up front so cards
// render with their background instantly instead of loading on first draw.
export function preloadSrcImages(): void {
  if (preloaded || typeof window === 'undefined') return
  preloaded = true
  for (const src of SRC_IMAGES) {
    const img = new Image()
    img.decoding = 'async'
    img.src = src
    const link = document.createElement('link')
    link.rel = 'preload'
    link.as = 'image'
    link.href = src
    document.head.appendChild(link)
  }
}

