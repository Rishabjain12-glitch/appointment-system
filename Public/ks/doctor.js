// Version B: the appointments table is built by KeshavSoft's json-to-dom-table.
// The import map in index.html tells the browser where "json-to-dom-table" lives.
import { Table } from "json-to-dom-table";
import { api, setupRegisterForm } from "/js/api.js";
import { startDoctorLive } from "/js/doctorLive.js";

const CONTAINER_ID = "list";
const { show } = setupRegisterForm({ onRegistered: refresh });

// json-to-dom-table uses each column's key as its heading, so we rename the keys
// to the words we want people to see ("No." instead of "pk").
const columns = ["No.", "Name", "Mobile", "Status"].map((columnName) => ({ columnName }));
const toRow = (a) => ({ "No.": a.pk, Name: a.name, Mobile: a.mobile, Status: a.status });

// The table offers three fixed row buttons (show / edit / delete) with fixed
// labels. We give each one our own meaning and relabel it after every draw.
const BUTTONS = {
    "ks-btn-show": { label: "Call", status: "Called" },
    "ks-btn-edit": { label: "Complete", status: "Completed" },
    "ks-btn-delete": { label: "Reset", status: "Waiting" }
};

let table = null; // created on first load, then only its rows are repainted

function relabel() {
    const container = document.getElementById(CONTAINER_ID);
    for (const [className, { label }] of Object.entries(BUTTONS)) {
        container.querySelectorAll(`.${className}`).forEach((b) => { b.textContent = label; });
    }
    // Headings of the three button columns: one "Actions" heading is enough.
    const headings = container.querySelectorAll("thead th");
    [...headings].slice(columns.length).forEach((th, i) => { th.textContent = i === 0 ? "Actions" : ""; });
}

async function changeStatus(record, status) {
    const pk = record["No."];
    try {
        await api.setStatus(pk, status);
        show(`#${pk} ${record.Name} → ${status}`, "ok");
        await refresh();
    } catch (err) {
        show(err.message, "error");
    }
}

function createTable(rows) {
    table = new Table({
        data: rows,
        columns,
        options: { options: { showButton: true, showEditButton: true, showDeleteButton: true } },
        actions: {
            // Each callback receives the clicked row's record.
            onShow: ({ record }) => changeStatus(record, BUTTONS["ks-btn-show"].status),
            onEdit: ({ record }) => changeStatus(record, BUTTONS["ks-btn-edit"].status),
            onDelete: ({ record }) => {
                changeStatus(record, BUTTONS["ks-btn-delete"].status);
                return false; // tells the table NOT to delete the row itself
            }
        }
    });
    table.render({ targetContainerId: CONTAINER_ID, type: "simple" });
}

async function refresh() {
    try {
        const rows = (await api.list()).map(toRow);
        if (!table) createTable(rows);
        else table.repaintBody({ data: rows });
        relabel();
    } catch (err) {
        show(`Could not load appointments: ${err.message}`, "error");
    }
}

refresh();
startDoctorLive(refresh); // WebSocket: refresh whenever the server reports a change
