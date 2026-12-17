/// <reference types="electron-vite/node" />

// libheif-js ships its types beside the bundle but names none for this entry (plan 9 decision 12: only heic-worker.ts uses it).
declare module 'libheif-js/wasm-bundle.js' {
  type HeifImage = {
    get_width(): number
    get_height(): number
    is_primary(): boolean
    display(img: { data: Uint8ClampedArray; width: number; height: number }, done: (d: { data: Uint8ClampedArray } | null) => void): void
    free(): void
  }
  const libheif: { HeifDecoder: new () => { decode(buf: Uint8Array): HeifImage[] } }
  export default libheif
}
