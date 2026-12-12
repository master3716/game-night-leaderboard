import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap, type LeaderboardEntry, type Schemas } from './client.ts'

// The API caps a page at 100 items. That is plenty for a group of friends;
// past that, these lists would need paging in the UI.
const PAGE = { page: 1, page_size: 100 }

export const keys = {
  players: ['players'] as const,
  games: ['games'] as const,
  game: (id: string) => ['games', id] as const,
  leaderboards: (gameId: string) => ['leaderboards', { gameId }] as const,
  leaderboard: (id: string) => ['leaderboard', id] as const,
  entries: (leaderboardId: string) => ['entries', leaderboardId] as const,
  // Under entries, so anything that refreshes the entries refreshes these too.
  winRate: (leaderboardId: string, playerId: string, scores: string) =>
    ['entries', leaderboardId, 'win-rate', playerId, scores] as const,
}

// ---- Auth -------------------------------------------------------------------

export function useLogin() {
  return useMutation({
    mutationFn: (body: Schemas['Credentials']) => unwrap(api.POST('/auth/login', { body })),
  })
}

export function useRegister() {
  return useMutation({
    mutationFn: (body: Schemas['RegisterRequest']) => unwrap(api.POST('/auth/register', { body })),
  })
}

// ---- Players ----------------------------------------------------------------

export function usePlayers() {
  return useQuery({
    queryKey: keys.players,
    queryFn: () => unwrap(api.GET('/players', { params: { query: PAGE } })),
    select: (list) => list.items ?? [],
  })
}

export function useUpdatePlayer(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas['UpdatePlayerRequest']) =>
      unwrap(api.PATCH('/players/{id}', { params: { path: { id } }, body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.players }),
  })
}

export function useDeletePlayer(id: string) {
  return useMutation({
    mutationFn: () => unwrap(api.DELETE('/players/{id}', { params: { path: { id } } })),
  })
}

// ---- Games ------------------------------------------------------------------

export function useGames() {
  return useQuery({
    queryKey: keys.games,
    queryFn: () => unwrap(api.GET('/games', { params: { query: PAGE } })),
    select: (list) => list.items ?? [],
  })
}

export function useGame(id: string) {
  return useQuery({
    queryKey: keys.game(id),
    queryFn: () => unwrap(api.GET('/games/{id}', { params: { path: { id } } })),
    // The leaderboard screen only learns its game's ID after loading.
    enabled: id !== '',
  })
}

export function useCreateGame() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas['CreateGameRequest']) => unwrap(api.POST('/games', { body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.games }),
  })
}

export function useUpdateGame(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas['UpdateGameRequest']) =>
      unwrap(api.PATCH('/games/{id}', { params: { path: { id } }, body })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.games }),
  })
}

export function useDeleteGame(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => unwrap(api.DELETE('/games/{id}', { params: { path: { id } } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.games }),
  })
}

// ---- Leaderboards -----------------------------------------------------------

export function useLeaderboards(gameId: string) {
  return useQuery({
    queryKey: keys.leaderboards(gameId),
    queryFn: () => unwrap(api.GET('/leaderboards', { params: { query: { ...PAGE, game_id: gameId } } })),
    select: (list) => list.items ?? [],
  })
}

export function useLeaderboard(id: string) {
  return useQuery({
    queryKey: keys.leaderboard(id),
    queryFn: () => unwrap(api.GET('/leaderboards/{id}', { params: { path: { id } } })),
  })
}

export function useCreateLeaderboard(gameId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => unwrap(api.POST('/leaderboards', { body: { game_id: gameId, name } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.leaderboards(gameId) }),
  })
}

export function useUpdateLeaderboard(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: Schemas['UpdateLeaderboardRequest']) =>
      unwrap(api.PATCH('/leaderboards/{id}', { params: { path: { id } }, body })),
    onSuccess: (leaderboard) => {
      queryClient.setQueryData(keys.leaderboard(id), leaderboard)
      return queryClient.invalidateQueries({ queryKey: keys.leaderboards(leaderboard.game_id) })
    },
  })
}

export function useDeleteLeaderboard(id: string, gameId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => unwrap(api.DELETE('/leaderboards/{id}', { params: { path: { id } } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.leaderboards(gameId) }),
  })
}

// ---- Leaderboard entries ----------------------------------------------------

export function useEntries(leaderboardId: string) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: keys.entries(leaderboardId),
    queryFn: () =>
      unwrap(
        api.GET('/leaderboards/{leaderboard_id}/players', {
          params: { path: { leaderboard_id: leaderboardId }, query: PAGE },
        }),
      ),
    select: (list) => list.items ?? [],
    // Several people may be keeping score on their own phones at the same
    // table, so poll for their changes while the leaderboard is open. Polling
    // pauses while our own score changes are in flight, so a poll can't
    // briefly show a score from before them.
    refetchInterval: () =>
      queryClient.isMutating({ mutationKey: scoreMutationKey(leaderboardId) }) > 0 ? false : 4000,
  })
}

export function useAddEntry(leaderboardId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (playerId: string) =>
      unwrap(
        api.POST('/leaderboards/{leaderboard_id}/players', {
          params: { path: { leaderboard_id: leaderboardId } },
          body: { player_id: playerId, score: 0 },
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.entries(leaderboardId) }),
  })
}

type EntryList = Schemas['LeaderboardPlayerList']

const scoreMutationKey = (leaderboardId: string) => ['set-score', leaderboardId] as const

/** Sets a score, showing the new value (and new ranking) before the server answers. */
export function useSetScore(leaderboardId: string) {
  const queryClient = useQueryClient()
  const key = keys.entries(leaderboardId)
  return useMutation({
    mutationKey: scoreMutationKey(leaderboardId),
    mutationFn: ({ playerId, score }: { playerId: string; score: number }) =>
      unwrap(
        api.PUT('/leaderboards/{leaderboard_id}/players/{player_id}', {
          params: { path: { leaderboard_id: leaderboardId, player_id: playerId } },
          body: { score },
        }),
      ),
    onMutate: async ({ playerId, score }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<EntryList>(key)
      queryClient.setQueryData<EntryList>(key, (list) =>
        list && {
          ...list,
          items: (list.items ?? []).map((e: LeaderboardEntry) => (e.player_id === playerId ? { ...e, score } : e)),
        },
      )
      return { previous }
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous)
    },
    // Reload from the server once the last of a burst of taps has finished.
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: scoreMutationKey(leaderboardId) }) === 1) {
        return queryClient.invalidateQueries({ queryKey: key })
      }
    },
  })
}

/**
 * A player's win rate on a leaderboard, from 0 to 100. `scores` should change
 * whenever any score on the leaderboard does (for example the scores joined
 * together), so the rate is fetched again after every change, including
 * changes other people make.
 */
export function useWinRate(leaderboardId: string, playerId: string, scores: string) {
  return useQuery({
    queryKey: keys.winRate(leaderboardId, playerId, scores),
    queryFn: () =>
      unwrap(
        api.GET('/leaderboards/{leaderboard_id}/players/{player_id}/stats', {
          params: { path: { leaderboard_id: leaderboardId, player_id: playerId } },
        }),
      ),
    select: (stats) => stats.win_rate,
    // Keep showing the last rate while the new one loads, instead of blanking.
    placeholderData: (previous) => previous,
    staleTime: Infinity,
  })
}

export function useRemoveEntry(leaderboardId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (playerId: string) =>
      unwrap(
        api.DELETE('/leaderboards/{leaderboard_id}/players/{player_id}', {
          params: { path: { leaderboard_id: leaderboardId, player_id: playerId } },
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.entries(leaderboardId) }),
  })
}
