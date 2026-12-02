/**
 * Represents a player connected to the game session.
 *
 * Managed automatically by `createGameReducer` -- players are added on join
 * and marked as disconnected on leave.
 */
export interface IPlayer {
  id: string;
  name: string;
  avatar?: string;
  isHost: boolean;
  connected: boolean;
}

/**
 * Base interface for game state. All game states must extend this.
 *
 * Provides `status` (e.g. `"lobby"`, `"playing"`) and a `players` record
 * that is managed automatically by the framework.
 */
export interface IGameState {
  status: string;
  players: Record<string, IPlayer>;
}

/**
 * Base interface for game actions. All custom actions must extend this.
 *
 * The `type` field is required; `payload`, `playerId`, and `timestamp` are optional
 * and can be used by game-specific logic. On actions from players the host
 * sets `playerId` (the sender) and `timestamp` (host clock, ms), overwriting
 * whatever the client sent.
 */
export interface IAction {
  type: string;
  payload?: unknown;
  playerId?: string;
  timestamp?: number;
}

/**
 * Internal actions managed automatically by `createGameReducer`.
 * These are dispatched by the framework -- consumers do not need to handle them.
 *
 * - `__HYDRATE__` -- Replaces state wholesale (server-to-client sync).
 * - `__PLAYER_JOINED__` -- Adds a player to `state.players`.
 * - `__PLAYER_LEFT__` -- Marks a player as disconnected (`connected: false`).
 * - `__PLAYER_RECONNECTED__` -- Restores a returning player (`connected: true`), preserving existing data. A `name` or `avatar` in the payload replaces the stored one, so a player who rejoins under a new name is renamed.
 * - `__PLAYER_REMOVED__` -- Permanently removes a timed-out disconnected player from `state.players`.
 */
export type InternalAction<S extends IGameState = IGameState> =
  | { type: "__HYDRATE__"; payload: S }
  | {
      type: "__PLAYER_JOINED__";
      payload: { id: string; name: string; avatar?: string };
    }
  | { type: "__PLAYER_LEFT__"; payload: { playerId: string } }
  | {
      type: "__PLAYER_RECONNECTED__";
      payload: { playerId: string; name?: string; avatar?: string };
    }
  | { type: "__PLAYER_REMOVED__"; payload: { playerId: string } };

/** Well-known internal action type strings. */
export const InternalActionTypes = {
  HYDRATE: "__HYDRATE__",
  PLAYER_JOINED: "__PLAYER_JOINED__",
  PLAYER_LEFT: "__PLAYER_LEFT__",
  PLAYER_RECONNECTED: "__PLAYER_RECONNECTED__",
  PLAYER_REMOVED: "__PLAYER_REMOVED__",
} as const;

const INTERNAL_ACTION_TYPE_SET: ReadonlySet<string> = new Set(
  Object.values(InternalActionTypes),
);

/**
 * Whether `type` is one of the framework's {@link InternalActionTypes}. The one
 * list every check uses, so a new internal type cannot be missed by one of them
 * (clients must never be able to dispatch these).
 */
export function isInternalActionType(type: string): boolean {
  return INTERNAL_ACTION_TYPE_SET.has(type);
}

/**
 * Type alias for a game reducer function.
 *
 * Accepts the current state and an action, and returns the new state.
 * Used by both `GameHostProvider` and `useGameClient` to define game logic.
 */
export type GameReducer<S extends IGameState, A extends IAction> = (
  state: S,
  action: A,
) => S;
