import { $, state } from "./state.js";
import { loadData, initAuthentication, localMode, resetLocalData } from "./dataService.js";
import { renderAdmin, initPlayerControls } from "./players.js";
import { renderCountdown } from "./countdown.js";
import { renderSession, setSessionRefresh } from "./session.js";
import { renderLeaderboard, renderRecords } from "./leaderboard.js";
import { renderHeadToHeadSelectors, renderHeadToHead } from "./headToHead.js";
import { renderHistory } from "./history.js";
import { notify } from "./utils.js";

function render() {
  renderAdmin();
  renderCountdown();
  renderSession();
  renderLeaderboard();
  renderRecords();
  renderHeadToHeadSelectors();
  renderHeadToHead();
  renderHistory();
}

async function refresh() {
  try {
    await loadData();
    render();
  } catch (error) {
    notify(error.message, true);
  }
}

function initDialogControls() {
  $("#close-login-dialog").addEventListener("click", () => {
    $("#login-dialog").close();
  });
  $("#close-player-dialog").addEventListener("click", () => {
    $("#player-dialog").close();
  });
  $("#login-form").addEventListener("submit", (event) => event.preventDefault());
  $("#player-form").addEventListener("submit", (event) => event.preventDefault());
}

initDialogControls();
setSessionRefresh(refresh);
initPlayerControls(refresh);
await initAuthentication(render);

if (localMode) {
  state.user = { local: true };
  $("#reset-local-data").addEventListener("click", async () => {
    if (!confirm("Ta bort alla lokala testspelare och testrundor?")) return;
    resetLocalData();
    await refresh();
    notify("Lokal testdata återställd.");
  });
}

await refresh();
