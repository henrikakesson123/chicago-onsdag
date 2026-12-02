import { state, $, completedSessions, entriesForSession, playerName } from "./state.js";
import { escapeHtml } from "./utils.js";

export function renderHeadToHeadSelectors() {
  const selects = [$("#h2h-player-1"), $("#h2h-player-2")];
  const previous = selects.map((select) => select.value);
  const options = '<option value="">Välj spelare</option>' + state.players
    .map((player) => `<option value="${player.id}">${escapeHtml(player.name)}</option>`)
    .join("");

  selects.forEach((select, index) => {
    select.innerHTML = options;
    select.value = previous[index] || (index === 0 ? state.players[0]?.id ?? "" : state.players[1]?.id ?? "");
    if (!select.dataset.bound) {
      select.addEventListener("change", renderHeadToHead);
      select.dataset.bound = "true";
    }
  });
}

export function renderHeadToHead() {
  const firstId = Number($("#h2h-player-1").value);
  const secondId = Number($("#h2h-player-2").value);
  const result = $("#head-to-head");
  if (!firstId || !secondId || firstId === secondId) {
    result.innerHTML = "Välj två olika spelare.";
    return;
  }

  const together = completedSessions().filter((session) => {
    const ids = new Set(entriesForSession(session.id).map((entry) => entry.player_id));
    return ids.has(firstId) && ids.has(secondId);
  });
  let firstWins = 0;
  let secondWins = 0;
  let ties = 0;

  together.forEach((session) => {
    const first = entriesForSession(session.id).find((entry) => entry.player_id === firstId);
    const second = entriesForSession(session.id).find((entry) => entry.player_id === secondId);
    if (Number.isFinite(first?.position) && Number.isFinite(second?.position)) {
      if (first.position < second.position) firstWins += 1;
      else if (second.position < first.position) secondWins += 1;
      else ties += 1;
    } else if (session.winner_id === firstId) firstWins += 1;
    else if (session.winner_id === secondId) secondWins += 1;
    else ties += 1;
  });

  result.innerHTML = together.length
    ? `<div class="h2h-score">
        <div><span>${escapeHtml(playerName(firstId))}</span><strong>${firstWins}</strong></div>
        <div><span>Rundor ihop</span><strong>${together.length}</strong></div>
        <div><span>${escapeHtml(playerName(secondId))}</span><strong>${secondWins}</strong></div>
      </div>${ties ? `<p class="muted">${ties} oavgjorda/utan fullständig placering.</p>` : ""}`
    : "De har inte spelat någon avslutad runda tillsammans.";
}
