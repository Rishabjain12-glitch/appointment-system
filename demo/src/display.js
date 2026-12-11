import { api } from "./api.js";
import { el } from "./el.js";

export function startDisplay(root) {
    const nowBox = root.querySelector(".now"), latestBox = root.querySelector(".latest-box");
    let last = "";
    const timeOf = (iso) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    function render({ current, latest }) {
        const key = JSON.stringify({ current, latest });
        if (key === last) return;
        const changed = JSON.stringify(current) !== JSON.stringify(JSON.parse(last || "{}").current);
        last = key;
        if (current) {
            nowBox.replaceChildren(el("div", `#${current.pk}`, "now-number"), el("p", current.name, "now-name"));
            if (changed) { nowBox.classList.remove("flash"); void nowBox.offsetWidth; nowBox.classList.add("flash"); }
        } else nowBox.replaceChildren(el("p", "No patient is being called right now.", "now-empty"));
        if (latest) {
            const pill = el("div", "", "latest");
            pill.append(el("span", "Latest update", "muted"), el("strong", `#${latest.pk} ${latest.name}`),
                el("span", latest.status, `chip ${latest.status}`), el("span", timeOf(latest.updatedAt), "muted"));
            latestBox.replaceChildren(pill);
        } else latestBox.replaceChildren();
    }
    async function poll() { try { render(await api.display()); } catch {} setTimeout(poll, 2000); }
    poll();
}
