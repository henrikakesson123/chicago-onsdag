import { $ } from "./state.js";
import { escapeHtml, formatNumber } from "./utils.js";
import { allStats, bestOf, longestWinStreak, currentDrought } from "./stats.js";

export function renderLeaderboard() {
  const rows = allStats();
  $("#leaderboard-body").innerHTML = rows.length
    ? rows.map((player, index) => {
      const chicago = player.chicagoGames === 0
        ? "–"
        : `${player.successful}/${player.attempted}${player.chicagoRate === null ? "" : ` (${(player.chicagoRate * 100).toFixed(0)}%)`}`;
      return `<tr><td>${index === 0 && player.wins ? "🏆 " : ""}${escapeHtml(player.name)}</td><td>${player.games}</td><td>${player.wins}</td><td>${(player.rate * 100).toFixed(1)}%</td><td>${player.avgScore === null ? "–" : formatNumber(player.avgScore)}</td><td>${player.bestScore ?? "–"}</td><td>${chicago}</td></tr>`;
    }).join("")
    : '<tr><td colspan="7" class="empty">Inga spelare ännu.</td></tr>';
}

export function renderRecords() {
  const stats = allStats().filter((player) => player.games);
  if (!stats.length) {
    $("#records").innerHTML = '<p class="empty">Inga rundor spelade.</p>';
    return;
  }

  const chicagoStats = stats.filter((player) => player.chicagoGames > 0);
  const mostWins = bestOf(stats, (player) => player.wins, false);
  const highScore = bestOf(stats, (player) => player.bestScore);
  const chicagoKing = chicagoStats.length ? bestOf(chicagoStats, (player) => player.successful, false) : null;
  const mostFailed = chicagoStats.length ? bestOf(chicagoStats, (player) => player.failed, false) : null;
  const streak = stats.map((player) => ({ ...player, value: longestWinStreak(player.id) })).sort((a, b) => b.value - a.value)[0];
  const drought = stats.map((player) => ({ ...player, value: currentDrought(player.id) })).sort((a, b) => b.value - a.value)[0];
  const mostSeconds = bestOf(stats, (player) => player.secondPlaces, false);
  const mostLasts = bestOf(stats, (player) => player.lastPlaces, false);
  const lowestScorePlayers = stats.filter((player) => player.lowestScore !== null);
  const lowestScore = lowestScorePlayers.length ? lowestScorePlayers.reduce((worst, player) => player.lowestScore < worst.lowestScore ? player : worst) : null;

  const records = [
    ["🏆 Tur i Spel", mostWins, `${mostWins.wins} vinster`, "Flest vinster"],
    ["💯 Heart of the Cards", highScore, highScore ? `${highScore.bestScore} poäng` : "Ingen registrerad poäng", "Högsta poäng"],
    ["🏙️ King Louie", chicagoKing, chicagoKing ? `${chicagoKing.successful} lyckade` : "Ingen statistik ännu", "Flest lyckade Chicagos"],
    ["💀 TBD", mostFailed, mostFailed ? `${mostFailed.failed} misslyckade` : "Ingen statistik ännu", "Flest misslyckade Chicagos"],
    ["🔥 TBD", streak, `${streak.value} i rad`, "Längsta vinstsvit"],
    ["🌵 Sandapa", drought, `${drought.value} rundor`, "Rundor i rad utan vinst"],
    ["🥈 Bajen Supporter", mostSeconds, `${mostSeconds.secondPlaces} andraplatser`, "Flest andraplatser"],
    ["❤️ Tur i Kärlek", mostLasts, `${mostLasts.lastPlaces} sistaplatser`, "Flest sistaplatser"],
    ["📉 TBD", lowestScore, lowestScore ? `${lowestScore.lowestScore} poäng` : "Ingen registrerad poäng", "Lägsta poäng"],
  ];

  $("#records").innerHTML = records.map(([label, player, value, description]) => `<div class="record"><p class="record-label">${label}</p><p class="record-value">${player ? escapeHtml(player.name) : "–"}</p><p class="muted">${value}</p>${description? `<p class="record-description">${description}</p>`: ""}</div>`).join("");
}
