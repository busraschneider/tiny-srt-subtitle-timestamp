import test from "node:test";
import assert from "node:assert/strict";

import { parseSrt, parseTimestamp, formatTimestamp } from "../src/index.js";

test("parseTimestamp handles a plain timestamp", () => {
  assert.equal(parseTimestamp("00:00:01,500"), 1500);
});

test("parseTimestamp handles hours", () => {
  assert.equal(parseTimestamp("01:02:03,004"), 3723004);
});

test("parseTimestamp rejects a bad separator", () => {
  assert.throws(() => parseTimestamp("00:00:01.500"), /invalid timestamp/);
});

test("parseTimestamp rejects out-of-range minutes", () => {
  assert.throws(() => parseTimestamp("00:60:00,000"), /invalid timestamp/);
});

test("formatTimestamp pads fields", () => {
  assert.equal(formatTimestamp(3723004), "01:02:03,004");
});

test("formatTimestamp round-trips with parseTimestamp", () => {
  const millis = 7261005;
  assert.equal(parseTimestamp(formatTimestamp(millis)), millis);
});

test("formatTimestamp rejects negative values", () => {
  assert.throws(() => formatTimestamp(-1), /invalid milliseconds/);
});

test("parseSrt parses a single cue", () => {
  const srt = [
    "1",
    "00:00:01,000 --> 00:00:02,000",
    "Hello world",
    "",
  ].join("\n");
  assert.deepEqual(parseSrt(srt), [
    { index: 1, start: 1000, end: 2000, text: "Hello world" },
  ]);
});

test("parseSrt preserves multi-line cue text", () => {
  const srt = [
    "1",
    "00:00:01,000 --> 00:00:02,000",
    "First line",
    "Second line",
    "",
  ].join("\n");
  assert.deepEqual(parseSrt(srt), [
    { index: 1, start: 1000, end: 2000, text: "First line\nSecond line" },
  ]);
});

test("parseSrt parses multiple cues", () => {
  const srt = [
    "1",
    "00:00:01,000 --> 00:00:02,000",
    "One",
    "",
    "2",
    "00:00:03,000 --> 00:00:04,000",
    "Two",
    "",
  ].join("\n");
  const cues = parseSrt(srt);
  assert.equal(cues.length, 2);
  assert.equal(cues[0].index, 1);
  assert.equal(cues[1].index, 2);
  assert.equal(cues[1].text, "Two");
});

test("parseSrt accepts CRLF line endings", () => {
  const srt = "1\r\n00:00:01,000 --> 00:00:02,000\r\nHello\r\n\r\n";
  assert.deepEqual(parseSrt(srt), [
    { index: 1, start: 1000, end: 2000, text: "Hello" },
  ]);
});

test("parseSrt tolerates blank lines between cues", () => {
  const srt = [
    "1",
    "00:00:01,000 --> 00:00:02,000",
    "One",
    "",
    "",
    "2",
    "00:00:03,000 --> 00:00:04,000",
    "Two",
    "",
  ].join("\n");
  assert.equal(parseSrt(srt).length, 2);
});

test("parseSrt rejects a missing timestamp line", () => {
  const srt = "1\nHello\n";
  assert.throws(() => parseSrt(srt), /invalid timestamp line/);
});

test("parseSrt rejects a cue that ends before it starts", () => {
  const srt = [
    "1",
    "00:00:05,000 --> 00:00:01,000",
    "Backwards",
    "",
  ].join("\n");
  assert.throws(() => parseSrt(srt), /ends before it starts/);
});

test("parseSrt rejects a cue with no text", () => {
  const srt = [
    "1",
    "00:00:01,000 --> 00:00:02,000",
    "",
  ].join("\n");
  assert.throws(() => parseSrt(srt), /has no subtitle text/);
});

test("parseSrt rejects a non-numeric cue index", () => {
  const srt = [
    "one",
    "00:00:01,000 --> 00:00:02,000",
    "Hello",
    "",
  ].join("\n");
  assert.throws(() => parseSrt(srt), /invalid cue index/);
});

test("parseSrt returns an empty array for empty input", () => {
  assert.deepEqual(parseSrt(""), []);
  assert.deepEqual(parseSrt("\n\n"), []);
});
