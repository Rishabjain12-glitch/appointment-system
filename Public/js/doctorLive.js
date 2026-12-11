// Used by both doctor pages: refreshes the list whenever the server says
// "something changed" (so two doctor tabs stay in step) and shows how many
// display screens are connected.
import { connectLive } from "/js/live.js";

export function startDoctorLive(refreshList) {
    const dot = document.getElementById("live-dot");
    const text = document.getElementById("live-text");
    const screensText = document.getElementById("screens-text");

    connectLive({
        role: "doctor",
        onState: () => refreshList(),
        onScreens: (screens) => {
            const names = screens.map((s) => s.name).join(", ");
            screensText.textContent = screens.length === 0
                ? "No display screens connected"
                : `${screens.length} display screen${screens.length === 1 ? "" : "s"} connected: ${names}`;
        },
        onStatus: (status) => {
            dot.classList.toggle("on", status === "live");
            text.textContent = status === "live" ? "Live" : status === "offline" ? "Reconnecting…" : "Connecting…";
        }
    });
}
