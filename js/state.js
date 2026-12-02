export const state = {
  players: [],
  sessions: [],
  sessionPlayers: [],
  user: null,
};

export const $ = (selector) => document.querySelector(selector);

export function activeSession() {
  return state.sessions.find((session) => session.status === "active");
}

export function completedSessions() {
  return state.sessions.filter((session) => session.status === "completed");
}

export function entriesForSession(sessionId) {
  return state.sessionPlayers.filter((entry) => entry.session_id === sessionId);
}

export function playerName(playerId) {
  return state.players.find((player) => player.id === playerId)?.name ?? "Okänd";
}
