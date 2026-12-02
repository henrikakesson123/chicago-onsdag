import { state, $, activeSession, entriesForSession, playerName } from "./state.js";
import { escapeHtml, notify } from "./utils.js";
import { startSession, finishSession, cancelSession } from "./dataService.js";

let refresh = async () => {};
export function setSessionRefresh(callback) { refresh = callback; }

export function renderSession() {
  const area = $("#session-area");
  const session = activeSession();

  if (!session) {
    renderNewSession(area);
    return;
  }

  const entries = entriesForSession(session.id);
  $("#session-heading").textContent = "Runda pågår";
  $("#session-help").textContent = entries.map((entry) => playerName(entry.player_id)).join(", ");

  if (!state.user) {
    area.innerHTML = '<p class="muted">Logga in som admin för att registrera resultatet.</p>';
    return;
  }

  area.innerHTML = `
    <div class="score-entry">
      ${entries.map((entry) => `
        <div class="score-row" data-player-id="${entry.player_id}">
          <strong>${escapeHtml(playerName(entry.player_id))}</strong>
          <label>Slutpoäng<input class="score" type="number" step="1" required></label>
          <label>Chicago-försök<input class="attempted" type="number" min="0" step="1" value="0"></label>
          <label>Lyckade<input class="successful" type="number" min="0" step="1" value="0"></label>
        </div>`).join("")}
    </div>
    <div class="session-actions">
      <button id="finish-session" class="primary" type="button">Spara resultat</button>
      <button id="cancel-session" class="danger" type="button">Avbryt</button>
    </div>`;

  $("#finish-session").addEventListener("click", saveResult);
  $("#cancel-session").addEventListener("click", removeSession);
}

function renderNewSession(area) {
  $("#session-heading").textContent = "Starta ny runda";
  $("#session-help").textContent = "Välj spelare och starta rundan.";

  if (!state.user) {
    area.innerHTML = '<p class="muted">Logga in för att starta en runda.</p>';
    return;
  }
  if (state.players.length < 2) {
    area.innerHTML = '<p class="empty">Lägg till minst två spelare.</p>';
    return;
  }

  area.innerHTML = `
    <div class="player-grid">
      ${state.players.map((player) => `
        <label class="player-choice">
          <input type="checkbox" name="participant" value="${player.id}">
          ${escapeHtml(player.name)}
        </label>`).join("")}
    </div>
    <button id="start-session" class="primary" type="button">Starta runda</button>`;
  $("#start-session").addEventListener("click", createSession);
}

async function createSession() {
  const playerIds = [...document.querySelectorAll('input[name="participant"]:checked')]
    .map((input) => Number(input.value));
  if (playerIds.length < 2) return notify("Välj minst två spelare.", true);

  try {
    await startSession(playerIds);
    notify("Runda startad.");
    await refresh();
  } catch (error) {
    notify(error.message, true);
  }
}

async function saveResult() {
  const session = activeSession();
  const rows = [...document.querySelectorAll(".score-row")].map((row) => ({
    player_id: Number(row.dataset.playerId),
    score: Number(row.querySelector(".score").value),
    attempted: Number(row.querySelector(".attempted").value),
    successful: Number(row.querySelector(".successful").value),
    scoreText: row.querySelector(".score").value,
  }));

  if (rows.some((row) => row.scoreText === "" || !Number.isInteger(row.score))) {
    return notify("Ange ett heltal som slutpoäng för alla spelare.", true);
  }
  if (rows.some((row) => !Number.isInteger(row.attempted) || row.attempted < 0 || !Number.isInteger(row.successful) || row.successful < 0 || row.successful > row.attempted)) {
    return notify("Chicago-värden måste vara heltal och lyckade kan inte överstiga försök.", true);
  }

  const sorted = [...rows].sort((a, b) => b.score - a.score);
  if (sorted.length > 1 && sorted[0].score === sorted[1].score) {
    return notify("Högsta poängen är delad. Avgör vinnaren innan rundan sparas.", true);
  }

  let previousScore = null;
  let position = 0;
  sorted.forEach((row, index) => {
    if (row.score !== previousScore) position = index + 1;
    row.position = position;
    row.chicagos_attempted = row.attempted;
    row.chicagos_successful = row.successful;
    delete row.attempted;
    delete row.successful;
    delete row.scoreText;
    previousScore = row.score;
  });

  try {
    await finishSession(session.id, sorted, sorted[0].player_id);
    notify(`${playerName(sorted[0].player_id)} registrerades som vinnare.`);
    await refresh();
  } catch (error) {
    notify(error.message, true);
  }
}

async function removeSession() {
  if (!confirm("Avbryt denna runda utan att spara resultat?")) return;
  try {
    await cancelSession(activeSession().id);
    notify("Runda avbruten.");
    await refresh();
  } catch (error) {
    notify(error.message, true);
  }
}
