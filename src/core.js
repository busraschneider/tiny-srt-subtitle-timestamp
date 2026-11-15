"use strict";

/**
 * Parses an SRT timestamp of the form `HH:MM:SS,mmm` into milliseconds.
 *
 * Why milliseconds instead of a Date: SRT times are wall-clock offsets from the
 * start of a media file, not absolute instants. A Date would drag in timezone
 * and epoch semantics that do not apply here.
 *
 * @param {string} text
 * @returns {number} milliseconds since 00:00:00,000
 * @throws {Error} when the text is not a valid SRT timestamp
 */
export function parseTimestamp(text) {
  if (typeof text !== "string") {
    throw new Error("timestamp must be a string");
  }
  const match = /^(\d{2}):(\d{2}):(\d{2}),(\d{3})$/.exec(text);
  if (match === null) {
    throw new Error(`invalid timestamp: ${text}`);
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const millis = Number(match[4]);
  if (minutes > 59 || seconds > 59) {
    throw new Error(`invalid timestamp: ${text}`);
  }
  return ((hours * 60 + minutes) * 60 + seconds) * 1000 + millis;
}

/**
 * Formats milliseconds as an SRT timestamp.
 *
 * @param {number} millis
 * @returns {string}
 * @throws {Error} when millis is not a non-negative finite integer
 */
export function formatTimestamp(millis) {
  if (!Number.isInteger(millis) || millis < 0) {
    throw new Error(`invalid milliseconds: ${millis}`);
  }
  const totalSeconds = Math.floor(millis / 1000);
  const ms = millis % 1000;
  const seconds = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minutes = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);
  const pad = (n, width) => String(n).padStart(width, "0");
  return `${pad(hours, 2)}:${pad(minutes, 2)}:${pad(seconds, 2)},${pad(ms, 3)}`;
}

/**
 * Parses a full SRT document into cue objects.
 *
 * Design decision: a blank line terminates a cue. This is the de facto SRT
 * convention and is what every player we care about emits. We do not try to
 * recover from missing blank lines between cues, because doing so would make
 * malformed input silently parse into the wrong number of cues.
 *
 * @param {string} text
 * @returns {Array<{index: number, start: number, end: number, text: string}>}
 * @throws {Error} when the document is malformed
 */
export function parseSrt(text) {
  if (typeof text !== "string") {
    throw new Error("srt input must be a string");
  }
  // Normalise newlines so the parser only has to reason about \n.
  const normalised = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalised.split("\n");
  const cues = [];
  let i = 0;
  while (i < lines.length) {
    // Skip blank lines separating cues.
    while (i < lines.length && lines[i].trim() === "") {
      i += 1;
    }
    if (i >= lines.length) {
      break;
    }
    const indexLine = lines[i].trim();
    if (!/^\d+$/.test(indexLine)) {
      throw new Error(`invalid cue index at line ${i + 1}: ${lines[i]}`);
    }
    const index = Number(indexLine);
    i += 1;
    if (i >= lines.length) {
      throw new Error(`missing timestamp line after cue ${index}`);
    }
    const timeLine = lines[i].trim();
    const timeMatch = /^(\d{2}:\d{2}:\d{2},\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2},\d{3})$/.exec(timeLine);
    if (timeMatch === null) {
      throw new Error(`invalid timestamp line for cue ${index}: ${lines[i]}`);
    }
    const start = parseTimestamp(timeMatch[1]);
    const end = parseTimestamp(timeMatch[2]);
    if (end < start) {
      throw new Error(`cue ${index} ends before it starts`);
    }
    i += 1;
    const textLines = [];
    while (i < lines.length && lines[i].trim() !== "") {
      textLines.push(lines[i]);
      i += 1;
    }
    if (textLines.length === 0) {
      throw new Error(`cue ${index} has no subtitle text`);
    }
    cues.push({
      index,
      start,
      end,
      text: textLines.join("\n"),
    });
  }
  return cues;
}
