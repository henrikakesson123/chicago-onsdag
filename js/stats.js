import { state, completedSessions, entriesForSession } from "./state.js";

export function playerStats(player) {
  const completedIds = new Set(completedSessions().map((session) => session.id));
  const entries = state.sessionPlayers.filter(
    (entry) => entry.player_id === player.id && completedIds.has(entry.session_id),
  );
  const scored = entries.filter((entry) => Number.isFinite(entry.score));
  const chicagoEntries = entries.filter((entry) => Number.isInteger(entry.chicagos_attempted));
  const wins = completedSessions().filter((session) => session.winner_id === player.id).length;
  const attempted = chicagoEntries.reduce((sum, entry) => sum + entry.chicagos_attempted, 0);
  const successful = chicagoEntries.reduce((sum, entry) => sum + entry.chicagos_successful, 0);
  const finishes = finishCounts(player.id);

  return {
    ...player,
    games: entries.length,
    wins,
    rate: entries.length ? wins / entries.length : 0,
    avgScore: scored.length
      ? scored.reduce((sum, entry) => sum + entry.score, 0) / scored.length
      : null,
    bestScore: scored.length ? Math.max(...scored.map((entry) => entry.score)) : null,
    chicagoGames: chicagoEntries.length,
    attempted,
    successful,
    failed: attempted - successful,
    chicagoRate: attempted ? successful / attempted : null,
    secondPlaces: finishes.secondPlaces,
    lastPlaces: finishes.lastPlaces,
    lowestScore: scored.length
      ? Math.min(...scored.map((entry) => entry.score))
      : null,
  };
}

export function allStats() {
  return state.players.map(playerStats).sort((a, b) =>
    b.wins - a.wins ||
    b.rate - a.rate ||
    (b.avgScore ?? -Infinity) - (a.avgScore ?? -Infinity) ||
    a.name.localeCompare(b.name)
  );
}

export function longestWinStreak(playerId) {
  let best = 0;
  let current = 0;
  [...completedSessions()].reverse().forEach((session) => {
    if (!entriesForSession(session.id).some((entry) => entry.player_id === playerId)) return;
    current = session.winner_id === playerId ? current + 1 : 0;
    best = Math.max(best, current);
  });
  return best;
}

export function currentDrought(playerId) {
  let drought = 0;
  for (const session of completedSessions()) {
    if (!entriesForSession(session.id).some((entry) => entry.player_id === playerId)) continue;
    if (session.winner_id === playerId) break;
    drought += 1;
  }
  return drought;
}

export function bestOf(rows, getter, requireValue = true) {
  const valid = rows.filter((row) => !requireValue || getter(row) !== null);
  return valid.length
    ? valid.reduce((best, row) => getter(row) > getter(best) ? row : best)
    : null;
}

export function finishCounts(playerId) {
  let secondPlaces = 0;
  let lastPlaces = 0;

  for (const session of completedSessions()) {
    const entries = entriesForSession(session.id);
    const playerEntry = entries.find(
      (entry) => entry.player_id === playerId,
    );

    if (!Number.isFinite(playerEntry?.position)) {
      continue;
    }

    if (playerEntry.position === 2) {
      secondPlaces += 1;
    }

    const knownPositions = entries
      .filter((entry) => Number.isFinite(entry.position))
      .map((entry) => entry.position);

    if (
      knownPositions.length === entries.length &&
      playerEntry.position === Math.max(...knownPositions)
    ) {
      lastPlaces += 1;
    }
  }

  return {
    secondPlaces,
    lastPlaces,
  };
}