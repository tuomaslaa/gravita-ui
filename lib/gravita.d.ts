export interface SpringBody {
  x: number
  y: number
  vx: number
  vy: number
}

/** Advance the body by dt seconds. Returns true while it is still moving. */
export function spring(
  body: SpringBody,
  x: number,
  y: number,
  dt: number,
  mass?: number,
  bounce?: number,
): boolean

export interface ToastOptions {
  /** Milliseconds until dismissal. Use zero to keep the toast open. */
  duration?: number
  /** Element to restore focus to after keyboard dismissal. */
  trigger?: HTMLElement | null
}

export interface Gravita {
  refresh(): void
  destroy(): void
  toast(message: string, options?: ToastOptions): () => void
}

export function initGravita(root?: Document | HTMLElement): Gravita
