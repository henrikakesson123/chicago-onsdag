import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const config = window.POKER_CONFIG;
const configured = config?.SUPABASE_URL && !config.SUPABASE_URL.startsWith("YOUR_")
  && config?.SUPABASE_ANON_KEY && !config.SUPABASE_ANON_KEY.startsWith("YOUR_");

const supabase = configured ? createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY) : null;

const state = { players: [], sessions: [], sessionPlayers: [], user: null };
const $ = (selector) => document.querySelector(selector);
const message = $("#message");

function notify(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
  message.hidden = false;
  window.clearTimeout(notify.timer);
  notify.timer = window.setTimeout(() => { message.hidden = true; }, 5000);
}

async function query(promise) {
  const { data, error } = await promise;
  if (error) throw error;
  return data ?? [];
}

async function loadData() {
  if (!supabase) {
    notify("Add your Supabase URL and anon key to config.js, then reload.", true);
    render();
    return;
  }
  try {
    const [players, sessions, sessionPlayers] = await Promise.all([
      query(supabase.from("players").select("id,name,active,created_at").eq("active", true).order("name")),
      query(supabase.from("poker_sessions").select("id,played_at,winner_id,status").order("played_at", { ascending: false })),
      query(supabase.from("session_players").select("session_id,player_id"))
    ]);
    Object.assign(state, { players, sessions, sessionPlayers });
    render();
  } catch (error) {
    notify(error.message, true);
  }
}

function activeSession() { return state.sessions.find(s => s.status === "active"); }
function playersForSession(sessionId) {
  const ids = new Set(state.sessionPlayers.filter(x => x.session_id === sessionId).map(x => x.player_id));
  return state.players.filter(p => ids.has(p.id));
}
function playerName(id) { return state.players.find(p => p.id === id)?.name ?? "Unknown"; }
function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
}

function render() {
  document.querySelectorAll(".admin-only").forEach(el => { el.hidden = !state.user; });
  $("#login-button").textContent = state.user ? "Logga ut" : "Admin login";
  renderSession();
  renderLeaderboard();
  renderHistory();
}

function renderSession() {
  const area = $("#session-area");
  const session = activeSession();
  if (session) {
    const participants = playersForSession(session.id);
    $("#session-heading").textContent = "Runda pågår";
    $("#session-help").textContent = participants.map(p => p.name).join(", ");
    if (!state.user) {
      area.innerHTML = '<p class="muted">Logga in som admin för att registrera vinnaren.</p>';
      return;
    }
    area.innerHTML = `
      <div class="session-actions">
        <label>Winner
          <select id="winner-select">${participants.map(p => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join("")}</select>
        </label>
        <button id="finish-session" class="primary" type="button">Avsluta runda</button>
        <button id="cancel-session" class="danger" type="button">Avbryt</button>
      </div>`;
    $("#finish-session").addEventListener("click", finishSession);
    $("#cancel-session").addEventListener("click", cancelSession);
    return;
  }

  $("#session-heading").textContent = "Starta ny runda";
  $("#session-help").textContent = "Välj spelare och starta rundan.";
  if (!state.user) {
    area.innerHTML = '<p class="muted">Logga in för att starta en runda.</p>';
    return;
  }
  if (!state.players.length) {
    area.innerHTML = '<p class="empty">Lägg till minst två spelare.</p>';
    return;
  }
  area.innerHTML = `
    <div class="player-grid">
      ${state.players.map(p => `<label class="player-choice"><input type="checkbox" name="participant" value="${p.id}"> ${escapeHtml(p.name)}</label>`).join("")}
    </div>
    <button id="start-session" class="primary" type="button">Starta runda</button>`;
  $("#start-session").addEventListener("click", startSession);
}

function renderLeaderboard() {
  const completed = state.sessions.filter(s => s.status === "completed");
  const body = $("#leaderboard-body");
  const rows = state.players.map(player => {
    const participations = state.sessionPlayers.filter(sp => sp.player_id === player.id && completed.some(s => s.id === sp.session_id)).length;
    const wins = completed.filter(s => s.winner_id === player.id).length;
    return { ...player, participations, wins, rate: participations ? wins / participations : 0 };
  }).sort((a,b) => b.wins - a.wins || b.rate - a.rate || a.name.localeCompare(b.name));
  body.innerHTML = rows.length ? rows.map((p, index) => `
    <tr><td>${index === 0 && p.wins ? "🏆 " : ""}${escapeHtml(p.name)}</td><td>${p.participations}</td><td>${p.wins}</td><td>${(p.rate * 100).toFixed(1)}%</td></tr>
  `).join("") : '<tr><td colspan="4" class="empty">Inga spelare ännu.</td></tr>';
}

function renderHistory() {
  const completed = state.sessions.filter(s => s.status === "completed").slice(0, 20);
  $("#history").innerHTML = completed.length ? completed.map(s => {
    const names = playersForSession(s.id).map(p => p.name).join(", ");
    const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(s.played_at));
    return `<article class="history-item"><div><p class="winner">${escapeHtml(playerName(s.winner_id))} vann!</p><p class="muted">${escapeHtml(names)}</p></div><p class="muted">${date}</p></article>`;
  }).join("") : '<p class="empty">Inga spelade rundor ännu.</p>';
}

async function startSession() {
  const playerIds = [...document.querySelectorAll('input[name="participant"]:checked')].map(x => Number(x.value));
  if (playerIds.length < 2) return notify("Lägg till minst två spelare.", true);
  try {
    const [session] = await query(supabase.from("poker_sessions").insert({ status: "active" }).select());
    await query(supabase.from("session_players").insert(playerIds.map(player_id => ({ session_id: session.id, player_id }))));
    notify("Runda startad.");
    await loadData();
  } catch (error) { notify(error.message, true); }
}

async function finishSession() {
  const session = activeSession();
  const winner_id = Number($("#winner-select").value);
  try {
    await query(supabase.from("poker_sessions").update({ winner_id, status: "completed" }).eq("id", session.id));
    notify(`${playerName(winner_id)} recorded as the winner.`);
    await loadData();
  } catch (error) { notify(error.message, true); }
}

async function cancelSession() {
  if (!confirm("Avbryt denna runda utan att spara resultat?")) return;
  try {
    await query(supabase.from("poker_sessions").delete().eq("id", activeSession().id));
    notify("Runda avbruten.");
    await loadData();
  } catch (error) { notify(error.message, true); }
}

$("#add-player-button").addEventListener("click", () => $("#player-dialog").showModal());
$("#save-player").addEventListener("click", async () => {
  const name = $("#player-name").value.trim();
  if (!name) return notify("Enter a player name.", true);
  try {
    await query(supabase.from("players").insert({ name }));
    $("#player-name").value = "";
    $("#player-dialog").close();
    notify(`${name} added.`);
    await loadData();
  } catch (error) { notify(error.message, true); }
});

$("#login-button").addEventListener("click", async () => {
  if (state.user) {
    await supabase.auth.signOut();
  } else {
    $("#login-dialog").showModal();
  }
});
$("#login-submit").addEventListener("click", async () => {
  const email = $("#email").value.trim();
  const password = $("#password").value;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return notify(error.message, true);
  $("#login-dialog").close();
  $("#password").value = "";
});

if (supabase) {
  const { data: { session } } = await supabase.auth.getSession();
  state.user = session?.user ?? null;
  supabase.auth.onAuthStateChange((_event, session) => { state.user = session?.user ?? null; render(); });
}
await loadData();
