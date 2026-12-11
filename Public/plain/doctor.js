// Version A: the appointments table is built with plain browser JavaScript.
import { api, setupRegisterForm } from "/js/api.js";
import { startDoctorLive } from "/js/doctorLive.js";

const list = document.getElementById("list");
const { show } = setupRegisterForm({ onRegistered: refresh });

// Which buttons each row gets, and which status each one sets.
const ACTIONS = [
    { label: "Call", status: "Called", enabledWhen: ["Waiting", "Called"] }, // Called -> call again
    { label: "Complete", status: "Completed", enabledWhen: ["Called"] },
    { label: "Reset", status: "Waiting", enabledWhen: ["Called", "Completed"] }
];

// Small helper: create an element with text (textContent never runs HTML,
// so a patient named "<script>" is shown as text, not executed).
const el = (tag, text = "", className = "") => {
    const node = document.createElement(tag);
    if (text !== "") node.textContent = text;
    if (className) node.className = className;
    return node;
};

function buildRow(appt) {
    const tr = el("tr");
    tr.append(
        el("td", `#${appt.pk}`, "num"),
        el("td", appt.name),
        el("td", appt.mobile)
    );

    const statusCell = el("td");
    statusCell.append(el("span", appt.status, `chip ${appt.status}`));
    tr.append(statusCell);

    const actionsCell = el("td", "", "actions-cell");
    for (const action of ACTIONS) {
        const isCall = action.label === "Call";
        const button = el("button", isCall && appt.status === "Called" ? "Call again" : action.label,
            `btn btn-sm${isCall ? " btn-primary" : ""}`);
        button.disabled = !action.enabledWhen.includes(appt.status);
        button.addEventListener("click", () => changeStatus(appt, action.status));
        actionsCell.append(button);
    }
    tr.append(actionsCell);
    return tr;
}

function render(appointments) {
    if (appointments.length === 0) {
        list.replaceChildren(el("p", "No appointments yet. Register a patient above.", "empty"));
        return;
    }
    const table = el("table");
    const headRow = el("tr");
    for (const title of ["No.", "Name", "Mobile", "Status", ""]) headRow.append(el("th", title));
    const thead = el("thead");
    thead.append(headRow);

    const tbody = el("tbody");
    tbody.append(...appointments.map(buildRow));

    table.append(thead, tbody);
    list.replaceChildren(table);
}

async function changeStatus(appt, status) {
    try {
        await api.setStatus(appt.pk, status);
        show(`#${appt.pk} ${appt.name} → ${status}`, "ok");
        await refresh();
    } catch (err) {
        show(err.message, "error");
    }
}

async function refresh() {
    try {
        render(await api.list());
    } catch (err) {
        show(`Could not load appointments: ${err.message}`, "error");
    }
}

refresh();
startDoctorLive(refresh); // WebSocket: refresh whenever the server reports a change
