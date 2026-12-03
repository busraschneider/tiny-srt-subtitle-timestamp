# tiny-srt-subtitle-timestamp

Parses and validates SRT subtitle files into structured cue objects with start and end times, expressed as integer milliseconds.

```js
import { parseSrt, parseTimestamp, formatTimestamp } from "tiny-srt-subtitle-timestamp";

const cues = parseSrt([
  "1",
  "00:00:01,000 --> 00:00:02,500",
  "Hello world",
  "",
].join("\n"));

// cues[0] === { index: 1, start: 1000, end: 2500, text: "Hello world" }

parseTimestamp("00:00:01,500"); // 1500
formatTimestamp(1500);          // "00:00:01,500"
```

## Why this exists

Most SRT handling code in the wild reaches for a date library, then quietly breaks on files that use `\r\n` or that have a cue ending before it starts. This library keeps the representation honest: an SRT timestamp is an offset from the start of playback, so it is stored as an integer count of milliseconds, not as a `Date`. The trade-off is that we reject rather than repair malformed input. An SRT file with a missing blank line between cues has no unambiguous reading, and guessing would silently produce the wrong number of cues. Callers who want leniency can catch the thrown `Error` and decide for themselves.

## The awkward edge

Cue text is preserved verbatim, including internal blank lines? No — a blank line always ends a cue. That is the one place where SRT files in the wild disagree, and we pick the player convention: a blank line terminates the cue. If a subtitle legitimately needs a blank line inside its text, it cannot be represented here.

## API

- `parseSrt(text)` → array of `{ index, start, end, text }`. `start` and `end` are integer milliseconds. Throws on malformed input.
- `parseTimestamp(text)` → integer milliseconds. Throws on malformed input.
- `formatTimestamp(millis)` → `"HH:MM:SS,mmm"`. Throws on negative or non-integer input.

## Performance

The window keeps a bounded buffer, so `push` is constant time and memory does not
grow with the length of the stream. `peak` and `trough` are linear in the window
size, which is the trade that keeps `push` cheap.

## Design notes

The window stores values eagerly rather than keeping running aggregates. Running
sums drift with floating point over long streams, and recomputing from a small
buffer is cheap enough that the drift is not worth the speed.

