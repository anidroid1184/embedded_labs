export type Backend = 'api' | 'browser'

const staticMode = ['true', '1'].includes(import.meta.env.VITE_STATIC_MODE ?? '')

async function detect(): Promise<Backend> {
  if (staticMode) return 'browser'
  try {
    const response = await fetch('/health')
    const body = (await response.json()) as { status?: string }
    return response.ok && body.status === 'ok' ? 'api' : 'browser'
  } catch {
    return 'browser'
  }
}

let backend: Promise<Backend> | undefined

/** Decided once per visit, so data never ends up split between both places. */
export function getBackend(): Promise<Backend> {
  backend ??= detect()
  return backend
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  if (!response.ok) {
    throw new ApiError(response.status, `${url}: ${response.status}`)
  }
  return (response.status === 204 ? undefined : await response.json()) as T
}
