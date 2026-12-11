// Display screen. Opens a WebSocket, shows the current call, and announces new calls.
// You can open as many of these as you like: every screen gets the same updates.
import { connectLive } from "/js/live.js";
import { enableSound, soundEnabled, announce, buildLine } from "/js/announce.js";

const nowBox = document.getElementById("now");
const captionBox = document.getElementById("caption");
const latestBox = document.getElementById("latest");
const liveText = document.getElementById("live");
const screenLabel = document.getElementById("screen-label");
const soundButton = document.getElementById("sound");
const testButton = document.getElementById("test-sound");

// ---------- this screen's name (kept across refreshes) ----------
const store = {
    get: (key) => { try { return sessionStorage.getItem(key); } catch { return null; } },
    set: (key, value) => { try { sessionStorage.setItem(key, value); } catch { /* private mode: fine */ } }
};
// ?screen=Waiting+Room names a screen; otherwise the server numbers it, and we keep that name.
let screenName = new URLSearchParams(location.search).get("screen") || store.get("screenName") || "";
let screenCount = 1;

const el = (tag, text = "", className = "") => {
    const node = document.createElement(tag);
    if (text !== "") node.textContent = text;
    if (className) node.className = className;
    return node;
};
const timeOf = (iso) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function showScreenLabel() {
    const others = screenCount > 1 ? ` · ${screenCount} screens connected` : "";
    screenLabel.textContent = screenName ? `${screenName}${others}` : "";
}

// ---------- drawing ----------
let lastDrawn = "";

function render({ current, latest }) {
    const key = JSON.stringify({ current, latest });
    if (key === lastDrawn) return; // nothing changed: leave the screen alone
    lastDrawn = key;

    if (current) {
        nowBox.replaceChildren(el("div", `#${current.pk}`, "now-number"), el("p", current.name, "now-name"));
        captionBox.textContent = `“${buildLine(current)}”`;
    } else {
        nowBox.replaceChildren(el("p", "No patient is being called right now.", "now-empty"));
        captionBox.textContent = "";
    }

    if (latest) {
        const pill = el("div", "", "latest");
        pill.append(
            el("span", "Latest update", "muted"),
            el("strong", `#${latest.pk} ${latest.name}`),
            el("span", latest.status, `chip ${latest.status}`),
            el("span", timeOf(latest.updatedAt), "muted")
        );
        latestBox.replaceChildren(pill);
    } else {
        latestBox.replaceChildren();
    }
}

function flash() {
    nowBox.classList.remove("flash");
    void nowBox.offsetWidth; // restart the CSS animation
    nowBox.classList.add("flash");
}

// ---------- new call or just a refresh? ----------
// Each call has a time (calledAt). A call newer than any we have seen is a NEW call.
// The very first state after loading is only shown, never announced: that is
// how a refreshed or newly opened screen recovers without shouting again.
let newestCallSeen = null;

function handleState(state) {
    render(state);

    const calledAt = state.current?.calledAt ?? "";
    if (newestCallSeen === null) { newestCallSeen = calledAt; return; }

    if (calledAt > newestCallSeen) {
        newestCallSeen = calledAt;
        flash();
        if (soundEnabled()) announce(state.current);
    }
}

// ---------- sound button (browsers need a click before any sound) ----------
soundButton.addEventListener("click", () => {
    enableSound();
    soundButton.hidden = true;
    testButton.hidden = false;
    document.getElementById("sound-hint").textContent = "Announcements are on. New calls will be heard on this screen.";
});
testButton.addEventListener("click", () =>
    announce({ pk: 7, name: "Test Patient", calledAt: new Date().toISOString() }));

// ---------- go live ----------
connectLive({
    role: "display",
    name: () => screenName, // read again on every reconnect
    onState: (state) => {
        if (state.you) { // the server tells us the name it gave us
            screenName = state.you.name;
            store.set("screenName", screenName);
            showScreenLabel();
        }
        handleState(state);
    },
    onScreens: (screens) => { screenCount = screens.length; showScreenLabel(); },
    onStatus: (status) => {
        liveText.classList.toggle("offline", status === "offline");
        liveText.textContent = status === "live" ? "Live: updates arrive instantly"
            : status === "offline" ? "Connection lost: retrying…" : "Connecting…";
    }
});
