import { api, setupRegisterForm } from "./api.js";
import { el } from "./el.js";

const ACTIONS = [
    { label: "Call", status: "Called", enabledWhen: ["Waiting", "Called"] },
    { label: "Complete", status: "Completed", enabledWhen: ["Called"] },
    { label: "Reset", status: "Waiting", enabledWhen: ["Called", "Completed"] }
];

export function startPlain(root) {
    const list = root.querySelector(".list");
    const { show } = setupRegisterForm(root, { onRegistered: refresh });

    function buildRow(a) {
        const tr = el("tr");
        tr.append(el("td", `#${a.pk}`, "num"), el("td", a.name), el("td", a.mobile));
        const st = el("td"); st.append(el("span", a.status, `chip ${a.status}`)); tr.append(st);
        const cell = el("td", "", "actions-cell");
        for (const act of ACTIONS) {
            const isCall = act.label === "Call";
            const b = el("button", isCall && a.status === "Called" ? "Call again" : act.label, `btn btn-sm${isCall ? " btn-primary" : ""}`);
            b.disabled = !act.enabledWhen.includes(a.status);
            b.addEventListener("click", () => change(a, act.status));
            cell.append(b);
        }
        tr.append(cell);
        return tr;
    }
    function render(rows) {
        if (!rows.length) { list.replaceChildren(el("p", "No appointments yet. Register a patient above.", "empty")); return; }
        const table = el("table"), thead = el("thead"), hr = el("tr"), tbody = el("tbody");
        for (const t of ["No.", "Name", "Mobile", "Status", ""]) hr.append(el("th", t));
        thead.append(hr); tbody.append(...rows.map(buildRow)); table.append(thead, tbody);
        list.replaceChildren(table);
    }
    async function change(a, status) {
        try { await api.setStatus(a.pk, status); show(`#${a.pk} ${a.name} → ${status}`, "ok"); await refresh(); }
        catch (e) { show(e.message, "error"); }
    }
    async function refresh() { render(await api.list()); }
    refresh();
    return { refresh };
}
