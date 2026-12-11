// Version B: same code as Public/ks/doctor.js, with json-to-dom-table bundled in.
import { Table } from "json-to-dom-table";
import { api, setupRegisterForm } from "./api.js";

const columns = ["No.", "Name", "Mobile", "Status"].map((columnName) => ({ columnName }));
const toRow = (a) => ({ "No.": a.pk, Name: a.name, Mobile: a.mobile, Status: a.status });
const BUTTONS = {
    "ks-btn-show": { label: "Call", status: "Called" },
    "ks-btn-edit": { label: "Complete", status: "Completed" },
    "ks-btn-delete": { label: "Reset", status: "Waiting" }
};

export function startKs(root, containerId) {
    const { show } = setupRegisterForm(root, { onRegistered: refresh });
    let table = null;

    function relabel() {
        const c = document.getElementById(containerId);
        for (const [cls, { label }] of Object.entries(BUTTONS)) c.querySelectorAll(`.${cls}`).forEach((b) => { b.textContent = label; });
        [...c.querySelectorAll("thead th")].slice(columns.length).forEach((th, i) => { th.textContent = i === 0 ? "Actions" : ""; });
    }
    async function change(record, status) {
        const pk = record["No."];
        try { await api.setStatus(pk, status); show(`#${pk} ${record.Name} → ${status}`, "ok"); await refresh(); }
        catch (e) { show(e.message, "error"); }
    }
    async function refresh() {
        const rows = (await api.list()).map(toRow);
        if (!table) {
            table = new Table({
                data: rows, columns,
                options: { options: { showButton: true, showEditButton: true, showDeleteButton: true } },
                actions: {
                    onShow: ({ record }) => change(record, "Called"),
                    onEdit: ({ record }) => change(record, "Completed"),
                    onDelete: ({ record }) => { change(record, "Waiting"); return false; }
                }
            });
            table.render({ targetContainerId: containerId, type: "simple" });
        } else table.repaintBody({ data: rows });
        relabel();
    }
    refresh();
    return { refresh };
}
