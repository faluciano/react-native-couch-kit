import { useState, useEffect, useRef, useCallback } from "react";
import {
  MessageTypes,
  generateId,
  DEFAULT_SYNC_INTERVAL,
  MAX_SYNC_INTERVAL,
  SYNC_BACKOFF_FACTOR,
  MAX_PENDING_PINGS,
} from "@couch-kit/core";
import { TransportReadyState, type ClientTransport } from "./transport";

interface TimeSyncState {
  offset: number; // Difference between server time and local time
  rtt: number; // Round Trip Time
}

/** How many recent PING/PONG samples the clock offset is chosen from. */
export const TIME_SYNC_SAMPLE_WINDOW = 8;

/**
 * Picks the clock offset to use from recent samples: the one with the lowest
 * round trip. A round trip is rarely symmetric, and the error in an offset
 * estimate is bounded by half its RTT, so the fastest sample is the most
 * accurate — a single slow PONG (common over the relay) no longer drags
 * `getServerTime()` off by tens of milliseconds.
 *
 * @param samples - Recent samples, any order. Must not be empty.
 */
export function bestTimeSyncSample(
  samples: readonly TimeSyncState[],
): TimeSyncState {
  let best = samples[0];
  for (const sample of samples) {
    if (sample.rtt < best.rtt) best = sample;
  }
  return best;
}

/**
 * Computes the clock offset and round-trip time between client and server.
 *
 * Uses a simplified NTP-style calculation:
 * - RTT = clientReceiveTime - clientSendTime
 * - Offset = (serverTime + RTT/2) - clientReceiveTime
 *
 * @param clientSendTime - Timestamp (ms) when the PING was sent.
 * @param clientReceiveTime - Timestamp (ms) when the PONG was received.
 * @param serverTime - Server timestamp (ms) included in the PONG payload.
 * @returns An object with `offset` (ms to add to `Date.now()` for server time) and `rtt` (round-trip time in ms).
 */
// Pure logic for testing
export function calculateTimeSync(
  clientSendTime: number,
  clientReceiveTime: number,
  serverTime: number,
) {
  const rtt = clientReceiveTime - clientSendTime;
  const latency = rtt / 2;
  const expectedServerTime = serverTime + latency;
  const offset = expectedServerTime - clientReceiveTime;

  return { offset, rtt };
}

/**
 * The interval to wait before the next PING, given the one just used.
 *
 * Grows geometrically to {@link MAX_SYNC_INTERVAL}: the first pings after
 * connecting are what converge the offset, and re-measuring it every few
 * seconds forever buys nothing — the clock difference does not move, while on a
 * relay transport each ping is a billed message in both directions and the only
 * traffic an idle table generates at all.
 *
 * @param current - Interval (ms) used for the ping just sent.
 * @returns The next interval, capped at {@link MAX_SYNC_INTERVAL}.
 */
export function nextSyncInterval(current: number): number {
  return Math.min(current * SYNC_BACKOFF_FACTOR, MAX_SYNC_INTERVAL);
}

/**
 * React hook that synchronizes the client clock with the host server.
 *
 * Periodically sends PING messages over the WebSocket and processes PONG
 * responses to estimate the clock offset and round-trip time.
 *
 * This hook is used internally by `useGameClient` and does not need to be
 * called directly. Access `getServerTime()` and `rtt` from the
 * `useGameClient` return value instead.
 *
 * @param socket - The **open** client transport, or `null` while there is none.
 *   Syncing starts when this becomes an open transport, so pass a value that
 *   changes identity on open (state, not a ref read during render).
 * @returns An object with `getServerTime` (returns estimated server time), `rtt`,
 *   `handlePong` (callback for PONG messages) and `seedServerTime` (a rough
 *   offset from an unsolicited server timestamp, used until the first PONG).
 */
export function useServerTime(socket: ClientTransport | null) {
  const [timeSync, setTimeSync] = useState<TimeSyncState>({
    offset: 0,
    rtt: 0,
  });

  // Ref to track ping timestamps
  const pings = useRef<Map<string, number>>(new Map());
  // Recent PING/PONG samples; the offset comes from the fastest of them.
  const samples = useRef<TimeSyncState[]>([]);

  // Function to get current server time
  const getServerTime = useCallback(() => {
    return Date.now() + timeSync.offset;
  }, [timeSync.offset]);

  // Handle PONG messages
  const handlePong = useCallback(
    (payload: { id: string; origTimestamp: number; serverTime: number }) => {
      const now = Date.now();
      const sentTime = pings.current.get(payload.id);

      if (sentTime) {
        const sample = calculateTimeSync(sentTime, now, payload.serverTime);
        pings.current.delete(payload.id);
        const window = samples.current;
        window.push(sample);
        if (window.length > TIME_SYNC_SAMPLE_WINDOW) window.shift();
        // `rtt` reports the latest measurement (current latency); the offset
        // comes from the most accurate recent sample.
        setTimeSync({
          offset: bestTimeSyncSample(window).offset,
          rtt: sample.rtt,
        });
      }
    },
    [],
  );

  /**
   * A rough offset from a server timestamp that arrived without a matching
   * PING (the `serverTime` in WELCOME). Used only until the first PONG, so
   * `getServerTime()` is close from the start — and stays close when PING/PONG
   * sync is turned off. Ignores the one-way latency.
   */
  const seedServerTime = useCallback((serverTime: number) => {
    if (samples.current.length > 0) return;
    setTimeSync((current) => ({
      offset: serverTime - Date.now(),
      rtt: current.rtt,
    }));
  }, []);

  // Periodic Sync
  //
  // The interval backs off from DEFAULT_SYNC_INTERVAL to MAX_SYNC_INTERVAL
  // rather than staying fast forever: the first few pings are what converge the
  // offset, and after that we are re-measuring a clock difference that does not
  // move. A self-rescheduling timeout is used instead of setInterval because
  // the delay changes between ticks. Backoff state lives inside the effect, so
  // a new socket — including a reconnect — starts fast again.
  useEffect(() => {
    if (!socket || socket.readyState !== TransportReadyState.OPEN) return;

    let delay = DEFAULT_SYNC_INTERVAL;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const sync = () => {
      // Prevent unbounded growth if PONGs are lost
      if (pings.current.size >= MAX_PENDING_PINGS) {
        const oldest = pings.current.keys().next().value;
        if (oldest !== undefined) pings.current.delete(oldest);
      }

      const id = generateId();
      const timestamp = Date.now();
      pings.current.set(id, timestamp);

      socket.send(
        JSON.stringify({
          type: MessageTypes.PING,
          payload: { id, timestamp },
        }),
      );

      delay = nextSyncInterval(delay);
      timer = setTimeout(sync, delay);
    };

    // Initial sync
    sync();

    const pending = pings.current;
    return () => {
      if (timer !== null) clearTimeout(timer);
      // PONGs for this socket's pings can no longer arrive.
      pending.clear();
    };
  }, [socket]);

  return { getServerTime, rtt: timeSync.rtt, handlePong, seedServerTime };
}
