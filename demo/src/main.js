import { startPlain } from "./plain.js";
import { startKs } from "./ks.js";
import { startDisplay } from "./display.js";
import { resetDemo } from "./api.js";

const views = ["plain", "keshavsoft", "display"];
const pages = {
    plain: startPlain(document.getElementById("plain")),
    keshavsoft: startKs(document.getElementById("keshavsoft"), "ks-list")
};
startDisplay(document.getElementById("display"));

function route() {
    const name = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : "plain";
    for (const v of views) document.getElementById(v).hidden = v !== name;
    document.querySelectorAll(".topbar nav a").forEach((a) => a.classList.toggle("active", a.hash === `#${name}`));
    pages[name]?.refresh(); // show changes made in the other doctor view
}
addEventListener("hashchange", route);
route();

document.getElementById("reset-demo").addEventListener("click", () => {
    resetDemo();
    pages.plain.refresh(); pages.keshavsoft.refresh();
});
