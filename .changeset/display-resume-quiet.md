---
"@couch-kit/display": patch
---

While a reconnected display is taking its room back, it no longer sends game frames before the relay confirms with `ROOM_RESUMED`. Those frames were refused with `NOT_IN_ROOM`, surfaced as spurious `onError` reports on every network blip, and counted against the display's rate limit; the state is re-sent once the room is back, as before. Socket `error` events are no longer reported separately either: the close that always follows reports the end of a room once.
