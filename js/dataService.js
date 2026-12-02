import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { state, $ } from "./state.js";
import { notify } from "./utils.js";

//const isLocalHost = ["localhost", "127.0.0.1", "::1"].includes(location.hostname);
const isLocalHost = false;
const storageKey = "chicago-onsdag-local-test-data-v1";
const config = window.POKER_CONFIG;

export const localMode = isLocalHost;
export const supabase = localMode
  ? null
  : createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY);

function emptyLocalData() {
  return {
    players: [],
    sessions: [],
    sessionPlayers: [],
    nextPlayerId: 1,
    nextSessionId: 1,
  };
}

function readLocalData() {
  const saved = localStorage.getItem(storageKey);
  return saved ? JSON.parse(saved) : emptyLocalData();
}

function writeLocalData(data) {
  localStorage.setItem(storageKey, JSON.stringify(data));
}

export function resetLocalData() {
  localStorage.removeItem(storageKey);
}

export async function loadData() {
  if (localMode) {
    const data = readLocalData();
    state.players = data.players.filter((player) => player.active);
    state.sessions = [...data.sessions].sort(
      (a, b) => new Date(b.played_at) - new Date(a.played_at),
    );
    state.sessionPlayers = data.sessionPlayers;
    state.user = { local: true };
    return;
  }

  const [playersResult, sessionsResult, entriesResult] = await Promise.all([
    supabase.from("players").select("id,name,active,created_at").eq("active", true).order("name"),
    supabase.from("poker_sessions").select("id,played_at,winner_id,status").order("played_at", { ascending: false }),
    supabase.from("session_players").select("session_id,player_id,score,position,chicagos_attempted,chicagos_successful"),
  ]);

  const error = playersResult.error ?? sessionsResult.error ?? entriesResult.error;
  if (error) {
    throw error;
  }

  state.players = playersResult.data ?? [];
  state.sessions = sessionsResult.data ?? [];
  state.sessionPlayers = entriesResult.data ?? [];
}

export async function addPlayer(name) {
  if (localMode) {
    const data = readLocalData();
    const duplicate = data.players.some(
      (player) => player.name.toLowerCase() === name.toLowerCase(),
    );
    if (duplicate) {
      throw new Error("Spelaren finns redan.");
    }

    data.players.push({
      id: data.nextPlayerId++,
      name,
      active: true,
      created_at: new Date().toISOString(),
    });
    writeLocalData(data);
    return;
  }

  const { error } = await supabase.from("players").insert({ name });
  if (error) throw error;
}

export async function startSession(playerIds) {
  if (localMode) {
    const data = readLocalData();
    const sessionId = data.nextSessionId++;
    data.sessions.push({
      id: sessionId,
      played_at: new Date().toISOString(),
      winner_id: null,
      status: "active",
    });
    data.sessionPlayers.push(
      ...playerIds.map((playerId) => ({
        session_id: sessionId,
        player_id: playerId,
        score: null,
        position: null,
        chicagos_attempted: 0,
        chicagos_successful: 0,
      })),
    );
    writeLocalData(data);
    return;
  }

  const { data: sessions, error: sessionError } = await supabase
    .from("poker_sessions")
    .insert({ status: "active" })
    .select();
  if (sessionError) throw sessionError;

  const rows = playerIds.map((playerId) => ({
    session_id: sessions[0].id,
    player_id: playerId,
  }));
  const { error } = await supabase.from("session_players").insert(rows);
  if (error) throw error;
}

export async function finishSession(sessionId, rows, winnerId) {
  if (localMode) {
    const data = readLocalData();
    rows.forEach((row) => {
      const entry = data.sessionPlayers.find(
        (item) => item.session_id === sessionId && item.player_id === row.player_id,
      );
      Object.assign(entry, row);
    });
    const session = data.sessions.find((item) => item.id === sessionId);
    Object.assign(session, { winner_id: winnerId, status: "completed" });
    writeLocalData(data);
    return;
  }

  const databaseRows = rows.map((row) => ({ ...row, session_id: sessionId }));
  const { error: entriesError } = await supabase
    .from("session_players")
    .upsert(databaseRows);
  if (entriesError) throw entriesError;

  const { error } = await supabase
    .from("poker_sessions")
    .update({ winner_id: winnerId, status: "completed" })
    .eq("id", sessionId);
  if (error) throw error;
}

export async function cancelSession(sessionId) {
  if (localMode) {
    const data = readLocalData();
    data.sessions = data.sessions.filter((session) => session.id !== sessionId);
    data.sessionPlayers = data.sessionPlayers.filter(
      (entry) => entry.session_id !== sessionId,
    );
    writeLocalData(data);
    return;
  }

  const { error } = await supabase.from("poker_sessions").delete().eq("id", sessionId);
  if (error) throw error;
}

export async function initAuthentication(render) {
  if (localMode) {
    $("#local-mode").hidden = false;
    $("#login-button").hidden = true;
    return;
  }

  const { data: { session } } = await supabase.auth.getSession();
  state.user = session?.user ?? null;

  supabase.auth.onAuthStateChange((_event, nextSession) => {
    state.user = nextSession?.user ?? null;
    render();
  });

  $("#login-button").addEventListener("click", async () => {
    if (state.user) {
      await supabase.auth.signOut();
    } else {
      $("#login-dialog").showModal();
    }
  });

  $("#login-submit").addEventListener("click", async () => {
    const { error } = await supabase.auth.signInWithPassword({
      email: $("#email").value.trim(),
      password: $("#password").value,
    });
    if (error) {
      notify(error.message, true);
      return;
    }
    $("#login-dialog").close();
    $("#password").value = "";
  });
}
