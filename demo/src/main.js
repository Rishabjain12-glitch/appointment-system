import { startPlain } from "./plain.js";
import { startKs } from "./ks.js";
import { startDisplay } from "./display.js";
import { resetDemo } from "./api.js";
import { send, listen } from "./liveLocal.js";

const views = ["plain", "keshavsoft", "display"];
const displayEl = document.getElementById("display");
const isDisplayVisible = () => !displayEl.hidden;

const pages = {
    plain: startPlain(document.getElementById("plain")),
    keshavsoft: startKs(document.getElementById("keshavsoft"), "ks-list")
};
startDisplay(displayEl, isDisplayVisible);

// ---------- which display screens are open? (other tabs tell us they are here) ----------
const screenId = Math.random().toString(36).slice(2, 8);
const screens = new Map(); // id -> { name, seen }   (other tabs only)
let myName = null;
try { myName = sessionStorage.getItem("demoScreenName"); } catch {}

// Take the lowest "Screen N" nobody else is using.
function pickName() {
    const used = new Set([...screens.values()].map((s) => s.name));
    let n = 1;
    while (used.has(`Screen ${n}`)) n++;
    myName = `Screen ${n}`;
    try { sessionStorage.setItem("demoScreenName", myName); } catch {}
}

function showScreens() {
    const now = Date.now();
    for (const [id, s] of screens) if (now - s.seen > 7000) screens.delete(id);
    const mine = isDisplayVisible() && myName ? [myName] : [];
    const names = [...mine, ...[...screens.values()].map((s) => s.name)];
    const text = names.length === 0 ? "No display screens open in this browser"
        : `${names.length} display screen${names.length === 1 ? "" : "s"} open: ${names.join(", ")}`;
    document.querySelectorAll(".screens-text").forEach((n) => { n.textContent = text; });
    const label = document.getElementById("screen-label");
    if (label) label.textContent = names.length > 1 ? `${myName} · ${names.length} screens open` : (myName ?? "");
}
const announcePresence = () => {
    if (isDisplayVisible() && myName) send({ type: "here", id: screenId, name: myName });
};

listen((message) => {
    if (message.type === "here") {
        screens.set(message.id, { name: message.name, seen: Date.now() });
        // Two tabs picked the same name at the same moment: the one with the larger id picks again.
        if (message.name === myName && message.id < screenId) { pickName(); announcePresence(); }
    }
    if (message.type === "bye") screens.delete(message.id);
    if (message.type === "who") announcePresence();
    showScreens();
});
setInterval(() => { announcePresence(); showScreens(); }, 3000);
addEventListener("pagehide", () => send({ type: "bye", id: screenId }));

// ---------- views ----------
function route() {
    const name = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : "plain";
    for (const v of views) document.getElementById(v).hidden = v !== name;
    document.querySelectorAll(".topbar nav a").forEach((a) => a.classList.toggle("active", a.hash === `#${name}`));
    pages[name]?.refresh?.();
    send({ type: "who" });
    if (name === "display" && !myName) {
        // Ask who is here, listen for half a second, then take a free name.
        setTimeout(() => { if (!myName) pickName(); announcePresence(); showScreens(); }, 500);
    }
    announcePresence();
    showScreens();
}
addEventListener("hashchange", route);
route();

document.getElementById("reset-demo").addEventListener("click", () => {
    resetDemo();
    pages.plain.refresh(); pages.keshavsoft.refresh();
});

// Doctor pages: another tab changed something -> reload the list.
listen((message) => {
    if (message.type === "changed") { pages.plain.refresh(); pages.keshavsoft.refresh(); }
});
