import createClient, { type Middleware } from 'openapi-fetch'
import type { components, paths } from './schema'

export type Schemas = components['schemas']
export type Player = Schemas['PlayerResponse']
export type Game = Schemas['GameResponse']
export type Leaderboard = Schemas['LeaderboardResponse']
export type LeaderboardEntry = Schemas['LeaderboardPlayerResponse']

const TOKEN_KEY = 'gamenight.token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

/** Called when the API rejects our token, so the app can sign the user out. */
let onUnauthorized: () => void = () => {}
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler
}

const authMiddleware: Middleware = {
  onRequest({ request }) {
    const token = tokenStore.get()
    if (token) request.headers.set('Authorization', `Bearer ${token}`)
    return request
  },
  onResponse({ request, response }) {
    // Only a rejected token means "signed out". A 401 from the login form
    // itself (wrong password) is sent without a token and is shown as an error.
    if (response.status === 401 && request.headers.has('Authorization')) {
      onUnauthorized()
    }
    return response
  },
}

export const api = createClient<paths>({ baseUrl: '/api' })
api.use(authMiddleware)

/** An error response from the API, with the server's human-readable detail. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type ErrorBody = { detail?: string; errors?: { message?: string; location?: string }[] }

/**
 * Returns the data of an openapi-fetch result, or throws an ApiError carrying
 * the server's message, so React Query can treat failures as errors.
 */
export async function unwrap<T>(
  request: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  const { data, error, response } = await request
  if (!response.ok) {
    const body = (error ?? {}) as ErrorBody
    const fieldMessages = body.errors?.map((e) => e.message).filter(Boolean)
    const message = fieldMessages?.length ? fieldMessages.join('. ') : body.detail
    throw new ApiError(response.status, message ?? 'Something went wrong. Try again.')
  }
  return data as T
}

/** A message for the user: the server's text written as a sentence. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Can’t reach the server. Check your connection and try again.'
  const text = error.message.trim()
  const sentence = text.charAt(0).toUpperCase() + text.slice(1)
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`
}
