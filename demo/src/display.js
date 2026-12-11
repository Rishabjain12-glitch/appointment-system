// Demo display screen. Same logic as Public/js/display.js, but the "server" is in
// this browser: other tabs are told about changes through BroadcastChannel.
import { api } from "./api.js";
import { el } from "./el.js";
import { listen } from "./liveLocal.js";
import { enableSound, soundEnabled, announce, buildLine } from "../../Public/js/announce.js";

export function startDisplay(root, isVisible) {
    const nowBox = root.querySelector(".now"), latestBox = root.querySelector(".latest-box");
    const caption = root.querySelector("#caption");
    const soundButton = root.querySelector("#sound"), testButton = root.querySelector("#test-sound");
    const timeOf = (iso) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    let lastDrawn = "";
    function render({ current, latest }) {
        const key = JSON.stringify({ current, latest });
        if (key === lastDrawn) return;
        lastDrawn = key;
        if (current) {
            nowBox.replaceChildren(el("div", `#${current.pk}`, "now-number"), el("p", current.name, "now-name"));
            caption.textContent = `“${buildLine(current)}”`;
        } else {
            nowBox.replaceChildren(el("p", "No patient is being called right now.", "now-empty"));
            caption.textContent = "";
        }
        if (latest) {
            const pill = el("div", "", "latest");
            pill.append(el("span", "Latest update", "muted"), el("strong", `#${latest.pk} ${latest.name}`),
                el("span", latest.status, `chip ${latest.status}`), el("span", timeOf(latest.updatedAt), "muted"));
            latestBox.replaceChildren(pill);
        } else latestBox.replaceChildren();
    }

    // A call newer than any seen so far is a NEW call. The first state after load
    // is only shown: that is how a refreshed screen recovers without shouting again.
    let newestCallSeen = null;
    function handleState(state) {
        render(state);
        const calledAt = state.current?.calledAt ?? "";
        if (newestCallSeen === null) { newestCallSeen = calledAt; return; }
        if (calledAt > newestCallSeen) {
            newestCallSeen = calledAt;
            if (!isVisible()) return;
            nowBox.classList.remove("flash"); void nowBox.offsetWidth; nowBox.classList.add("flash");
            if (soundEnabled()) { try { announce(state.current); } catch { /* sound blocked here */ } }
        }
    }

    async function check() { try { handleState(await api.display()); } catch { /* ignore */ } }

    soundButton.addEventListener("click", () => {
        try { enableSound(); } catch { /* sound blocked here */ }
        soundButton.hidden = true; testButton.hidden = false;
        root.querySelector("#sound-hint").textContent = "Announcements are on. New calls will be heard on this screen.";
    });
    testButton.addEventListener("click", () => {
        try { announce({ pk: 7, name: "Test Patient", calledAt: new Date().toISOString() }); } catch { /* ignore */ }
    });

    listen((message) => { if (message.type === "changed") check(); }); // instant, like a push
    (async function poll() { await check(); setTimeout(poll, 2000); })(); // safety net if the channel is unavailable
}
