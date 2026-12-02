import { $, completedSessions, entriesForSession, playerName } from "./state.js";
import { escapeHtml } from "./utils.js";

function resultDetails(entry) {
  const scoreText = Number.isFinite(entry.score)
    ? `${entry.score} poäng`
    : "Poäng ej registrerade";

  const chicagoRecorded = Number.isInteger(entry.chicagos_attempted);
  const chicagoText = chicagoRecorded
    ? `Chicagos: ${entry.chicagos_successful} lyckade av ${entry.chicagos_attempted} försök`
    : "Chicago-statistik ej registrerad";

  return `
    <span>${scoreText}</span>
    <span>${chicagoText}</span>
  `;
}

export function renderHistory() {
  const sessions = completedSessions().slice(0, 20);

  $("#history").innerHTML = sessions.length
    ? sessions.map((session) => {
      const entries = entriesForSession(session.id).sort(
        (a, b) => (a.position ?? 999) - (b.position ?? 999),
      );
      const date = new Intl.DateTimeFormat("sv-SE", {
        dateStyle: "medium",
      }).format(new Date(session.played_at));

      return `
        <article class="history-item">
          <div class="history-title">
            <p class="winner">${escapeHtml(playerName(session.winner_id))} vann!</p>
            <p class="muted">${date}</p>
          </div>
          <ul class="result-list">
            ${entries.map((entry) => `
              <li class="result-row">
                <strong>${entry.position ? `${entry.position}.` : "–"}</strong>
                <span>${escapeHtml(playerName(entry.player_id))}</span>
                <span class="result-details">
                  ${resultDetails(entry)}
                </span>
              </li>`).join("")}
          </ul>
        </article>`;
    }).join("")
    : '<p class="empty">Inga spelade rundor ännu.</p>';
}
