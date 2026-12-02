import { state, $ } from "./state.js";
import { notify } from "./utils.js";
import { addPlayer } from "./dataService.js";

export function renderAdmin() {
  document.querySelectorAll(".admin-only").forEach((element) => {
    element.hidden = !state.user;
  });
  $("#login-button").textContent = state.user ? "Logga ut" : "Admin login";
}

export function initPlayerControls(refresh) {
  $("#add-player-button").addEventListener("click", () => {
    $("#player-dialog").showModal();
  });

  $("#save-player").addEventListener("click", async () => {
    const name = $("#player-name").value.trim();
    if (!name) return notify("Ange ett spelarnamn.", true);

    try {
      await addPlayer(name);
      $("#player-name").value = "";
      $("#player-dialog").close();
      notify(`${name} tillagd.`);
      await refresh();
    } catch (error) {
      notify(error.message, true);
    }
  });
}
