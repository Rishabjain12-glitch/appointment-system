// Display screen: asks the server every 2 seconds "who is being called?"
// (HTTP polling — the simplest way to stay in sync without WebSockets).
import { api } from "/js/api.js";

const POLL_MS = 2000;
const nowBox = document.getElementById("now");
const latestBox = document.getElementById("latest");
const live = document.getElementById("live");

let lastShown = ""; // remembers what is on screen, to redraw only on change

const el = (tag, text = "", className = "") => {
    const node = document.createElement(tag);
    if (text !== "") node.textContent = text;
    if (className) node.className = className;
    return node;
};

const timeOf = (iso) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function render({ current, latest }) {
    const key = JSON.stringify({ current, latest });
    if (key === lastShown) return; // nothing changed: leave the screen alone
    const callChanged = JSON.stringify(current) !== JSON.stringify(JSON.parse(lastShown || "{}").current);
    lastShown = key;

    if (current) {
        nowBox.replaceChildren(el("div", `#${current.pk}`, "now-number"), el("p", current.name, "now-name"));
        if (callChanged) {
            nowBox.classList.remove("flash");
            void nowBox.offsetWidth; // restart the CSS animation
            nowBox.classList.add("flash");
        }
    } else {
        nowBox.replaceChildren(el("p", "No patient is being called right now.", "now-empty"));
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

async function poll() {
    try {
        render(await api.display());
        live.textContent = "Live — updates every 2 seconds";
        live.classList.remove("offline");
    } catch {
        live.textContent = "Connection lost — retrying…";
        live.classList.add("offline");
    }
    setTimeout(poll, POLL_MS); // schedule the next check only after this one finished
}

poll();
