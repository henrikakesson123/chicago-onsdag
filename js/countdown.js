import { $, completedSessions, playerName } from "./state.js";

export function renderCountdown() {
  const now = new Date();
  const next = new Date(now);
  let daysUntilWednesday = (3 - now.getDay() + 7) % 7;

  next.setDate(now.getDate() + daysUntilWednesday);
  next.setHours(18, 0, 0, 0);

  if (daysUntilWednesday === 0 && now >= next) {
    daysUntilWednesday = 7;
    next.setDate(next.getDate() + 7);
  }

  $("#wednesday-countdown").textContent = daysUntilWednesday === 0
    ? "Chicago ikväll!"
    : daysUntilWednesday === 1
      ? "1 dag kvar"
      : `${daysUntilWednesday} dagar kvar`;

  $("#wednesday-date").textContent =
    new Intl.DateTimeFormat("sv-SE", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(next) + " kl. 18:00";

  const latest = completedSessions()[0];
  $("#reigning-champion").textContent = latest
    ? playerName(latest.winner_id)
    : "Ingen ännu";
}
