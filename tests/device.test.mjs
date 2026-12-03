// The phone and tablet check at page load (Hawkins.blockedDevice) and where the page runs it.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../hawkins.js";

const { Hawkins } = globalThis;
const html = fs.readFileSync(new URL("../reference-game-hawkins.html", import.meta.url), "utf8");

const UA = {
  // From the November pilot (both partners of one dyad played on iPhones).
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1",
  androidPhone: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  androidTablet: "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  ipadOld: "Mozilla/5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
  // iPadOS Safari's default ("desktop") user agent is a Mac's.
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15",
  windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  linux: "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
};
const computer = { maxTouchPoints: 0, coarsePointer: false, finePointer: true };

test("phones are blocked", () => {
  assert.equal(Hawkins.blockedDevice({ ...computer, userAgent: UA.iphone, maxTouchPoints: 5, coarsePointer: true, finePointer: false }), "phone");
  assert.equal(Hawkins.blockedDevice({ ...computer, userAgent: UA.androidPhone, maxTouchPoints: 5, coarsePointer: true, finePointer: false }), "phone");
});

test("tablets are blocked, including an iPad that reports itself as a Mac", () => {
  assert.equal(Hawkins.blockedDevice({ ...computer, userAgent: UA.androidTablet, maxTouchPoints: 10 }), "tablet");
  assert.equal(Hawkins.blockedDevice({ ...computer, userAgent: UA.ipadOld, maxTouchPoints: 5 }), "tablet");
  assert.equal(Hawkins.blockedDevice({ userAgent: UA.mac, maxTouchPoints: 5, coarsePointer: true, finePointer: false }), "tablet");
  // An iPad with a trackpad still reports touch points.
  assert.equal(Hawkins.blockedDevice({ userAgent: UA.mac, maxTouchPoints: 5, coarsePointer: false, finePointer: true }), "tablet");
});

test("a phone or tablet asking for the desktop site is blocked by its pointer", () => {
  assert.equal(Hawkins.blockedDevice({ userAgent: UA.linux, maxTouchPoints: 5, coarsePointer: true, finePointer: false }), "tablet");
});

test("computers pass, including touchscreen laptops", () => {
  assert.equal(Hawkins.blockedDevice({ ...computer, userAgent: UA.windows }), null);
  assert.equal(Hawkins.blockedDevice({ ...computer, userAgent: UA.mac }), null);
  assert.equal(Hawkins.blockedDevice({ ...computer, userAgent: UA.linux }), null);
  // Touchscreen laptop: touch points, and a coarse primary pointer in some browsers, but a trackpad.
  assert.equal(Hawkins.blockedDevice({ userAgent: UA.windows, maxTouchPoints: 10, coarsePointer: true, finePointer: true }), null);
});

test("the page checks the device before the timeline runs, and can turn the check off", () => {
  assert.match(html, /BLOCK_PHONES_AND_TABLETS: true,/);
  const start = html.slice(html.indexOf("    async function start() {"));
  const check = start.indexOf("const device = CONFIG.BLOCK_PHONES_AND_TABLETS ? deviceVerdict() : null;");
  const run = start.indexOf("await jsPsych.run([");
  assert.ok(check > 0 && check < run, "the check comes before jsPsych.run");
  assert.match(start.slice(check, run), /blockDevice\(device\);\s*return;/);
});

test("the block screen asks for a computer or a return, and saves a row on JATOS without ending the study", () => {
  const block = html.slice(html.indexOf("    function blockDevice(device) {"), html.indexOf("    async function start() {"));
  assert.match(block, /you've opened it on a phone or tablet/);
  assert.match(block, /If you have a computer available, you can open the study there now\. Otherwise, please\s+return the study on Prolific\./);
  assert.match(block, /ended_reason: "blocked_device"/);
  assert.match(block, /jatos\.submitResultData\(/);
  assert.doesNotMatch(block, /endStudy/);
  assert.doesNotMatch(block, /reject|paid|payment/i);
});
