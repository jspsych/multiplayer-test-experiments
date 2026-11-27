// =================================================================================================
// Participant-facing round display for reference-game-hawkins.html: the progress, score and timer
// panels, the round's result message, and the chat labels. Ported from the gameplay-clarity work in
// PR #40 by @htsukamoto5.
//
// Presentation only. Deadlines, scoring and saving stay in the plugin and the page: the page decides
// what a round's result is (Hawkins.submissionResult) and when the timer is running, and this file
// only draws it.
// =================================================================================================
(function (global) {
  const P = ".jspsych-multiplayer-reference-game";

  // Time left on the countdown as m:ss ("3:00", "0:09").
  function clock(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  // A length of time in words, for instructions: "3 minutes", "1 minute 30 seconds", "45 seconds".
  function duration(seconds) {
    const s = Math.max(0, Math.round(seconds));
    const unit = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
    const minutes = Math.floor(s / 60);
    const rest = s % 60;
    if (minutes === 0) return unit(rest, "second");
    return rest === 0 ? unit(minutes, "minute") : `${unit(minutes, "minute")} ${unit(rest, "second")}`;
  }

  // The round header: trial progress, number correct and time remaining in separate panels, then
  // the line that carries the round's result ("Correct!", "Incorrect." or "Time's up! …").
  // `score` is the count of saved `correct: true` rows before this round; `result` adds the current
  // round on top of it. In practice (`phase: "practice"`) the panels say so, and count practice
  // rounds only; the page resets both for the main game.
  function header({ round, total, score, seconds, phase = "main" }) {
    const practice = phase === "practice";
    return `<div class="hk-status">
      <div class="hk-stat"><span>${practice ? "Practice" : "Progress"}</span><strong>${practice ? "Round" : "Trial"} ${round} of ${total}</strong></div>
      <div class="hk-stat"><span>${practice ? "Practice correct" : "Number correct"}</span><strong id="hk-score" data-score="${score}">${score}</strong></div>
      <div class="hk-stat hk-timer"><span>Time remaining</span><strong id="round-remaining">${clock(seconds)}</strong><small id="hk-time-hint"></small></div>
    </div>
    <p id="round-note" class="hk-round-note" aria-live="polite"></p>`;
  }

  // Labels the plugin's chat: a heading over the message log with an empty-state hint, and a label
  // and role-specific help over the input. Runs once per round, after the plugin has drawn the trial.
  function chat(display, role) {
    const input = display.querySelector(`${P}-chat-input`);
    if (!input || display.querySelector(".hk-chat-label")) return;
    const log = display.querySelector(`${P}-chat-log`);
    if (log) {
      const heading = document.createElement("h2");
      heading.id = "hk-conversation-title";
      heading.className = "hk-chat-label";
      heading.textContent = "Conversation with your partner";
      log.before(heading);
      log.setAttribute("aria-labelledby", heading.id);
      const conversation = document.createElement("div");
      conversation.className = "hk-conversation";
      log.before(conversation);
      conversation.append(log);
      const empty = document.createElement("p");
      empty.className = "hk-conversation-empty";
      empty.textContent = "Messages you and your partner send will appear here.";
      conversation.append(empty);
    }
    input.id = "hk-chat-input";
    input.setAttribute("aria-describedby", "hk-chat-help");
    const label = document.createElement("label");
    label.className = "hk-chat-label";
    label.htmlFor = input.id;
    label.textContent = "Message your partner";
    const help = document.createElement("p");
    help.id = "hk-chat-help";
    help.className = "hk-chat-help";
    help.textContent =
      role === "director"
        ? "Describe the shape outlined in yellow. Send at least one message each round so the Matcher can choose."
        : "Ask questions here if the description is unclear. You can choose a shape once the Director sends a message.";
    input.closest("form")?.before(label, help);
    input.placeholder = role === "director" ? "Type your description here…" : "Type a message or question here…";
  }

  // Marks the timer panel urgent during the last `warningSeconds` of a running round. `active` is
  // false once the round has a result, which clears the warning.
  function timer(display, seconds, warningSeconds, active) {
    const urgent = Boolean(active) && seconds <= warningSeconds;
    display.querySelector(".hk-timer")?.classList.toggle("is-urgent", urgent);
    const hint = display.querySelector("#hk-time-hint");
    if (hint) hint.textContent = urgent ? `Less than ${warningSeconds} seconds left` : "";
  }

  const RESULT_TEXT = { correct: "Correct!", incorrect: "Incorrect.", timeout: "Time's up!" };

  // Shows the round's result: "correct", "incorrect" or "timeout" (Hawkins.submissionResult).
  // `message` replaces the default wording (the page passes the timeout's cause). The score panel
  // becomes the saved count plus one for a correct round. It is recomputed from that saved count
  // each time, so repeated calls during the feedback window never count the round twice.
  function result(display, kind, message) {
    if (!(kind in RESULT_TEXT)) return;
    const note = display.querySelector("#round-note");
    if (note) {
      note.textContent = message ?? RESULT_TEXT[kind];
      note.classList.toggle("is-correct", kind === "correct");
      note.classList.toggle("is-wrong", kind === "incorrect");
      note.classList.toggle("is-timeout", kind === "timeout");
    }
    // Lets the page label the Director's outlined cells after a wrong pick. The plugin rebuilds
    // the game root each round, so the class never carries over.
    const game = display.querySelector(".jspsych-multiplayer-reference-game");
    if (game) game.classList.toggle("hk-result-wrong", kind === "incorrect");
    const score = display.querySelector("#hk-score");
    if (score) score.textContent = String(Number(score.dataset.score) + (kind === "correct" ? 1 : 0));
  }

  global.HawkinsUI = { header, chat, timer, result, clock, duration };
})(typeof globalThis !== "undefined" ? globalThis : this);
