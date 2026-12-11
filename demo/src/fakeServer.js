// Stand-in for the Node server: same rules as src/appointmentService.js,
// but records live in this browser's storage instead of Data/appointments.json.
import { send } from "./liveLocal.js";

const KEY = "appointment-demo-v1";
const STATUSES = ["Waiting", "Called", "Completed"];
let memory = null; // used when browser storage is unavailable

function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch {}
    return memory ?? seed();
}
function save(rows) {
    memory = rows;
    try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch {}
    send({ type: "changed" }); // tell the other tabs right away (the demo's "WebSocket")
}
function seed() {
    const t = Date.now();
    const at = (m) => new Date(t - m * 60000).toISOString();
    const rows = [
        { pk: 1, name: "Asha Verma", mobile: "9876543210", status: "Completed", createdAt: at(30), updatedAt: at(12) },
        { pk: 2, name: "Ravi Kumar", mobile: "9123456780", status: "Called", createdAt: at(25), updatedAt: at(10), calledAt: at(10) },
        { pk: 3, name: "Meera Nair", mobile: "9988776655", status: "Waiting", createdAt: at(20), updatedAt: at(20) }
    ];
    save(rows);
    return rows;
}
const fail = (status, message) => { const e = new Error(message); e.status = status; throw e; };

export function resetDemo() { memory = null; try { localStorage.removeItem(KEY); } catch {} seed(); }

export function listAppointments() { return [...load()].sort((a, b) => a.pk - b.pk); }

export function registerAppointment({ name, mobile }) {
    name = String(name ?? "").trim(); mobile = String(mobile ?? "").trim();
    if (!name) fail(400, "name is required");
    if (!mobile) fail(400, "mobile is required");
    if (!/^[0-9]{10}$/.test(mobile)) fail(400, "mobile format invalid");
    const rows = load();
    const pk = rows.reduce((m, r) => Math.max(m, Number(r.pk) || 0), 0) + 1; // same as kschema
    const now = new Date().toISOString();
    const rec = { name, mobile, status: "Waiting", createdAt: now, updatedAt: now, pk };
    rows.push(rec); save(rows);
    return rec;
}

export function updateStatus(pkIn, status) {
    const pk = Number(pkIn);
    if (!Number.isInteger(pk)) fail(400, "Appointment number must be a number");
    if (!STATUSES.includes(status)) fail(400, `Status must be one of ${STATUSES.join(", ")}`);
    const rows = load();
    const i = rows.findIndex((r) => r.pk === pk);
    if (i < 0) fail(404, `Appointment ${pk} not found`);
    const time = new Date().toISOString();
    rows[i] = { ...rows[i], status, updatedAt: time };
    if (status === "Called") rows[i].calledAt = time; // same rule as the real server
    save(rows);
    return rows[i];
}

export function getDisplayState() {
    const all = load();
    const newestFirst = (key) => (a, b) => String(b[key] ?? "").localeCompare(String(a[key] ?? ""));
    const view = (a) => a && { pk: a.pk, name: a.name, status: a.status, updatedAt: a.updatedAt, calledAt: a.calledAt ?? null };
    const called = all.filter((a) => a.status === "Called").sort(newestFirst("calledAt"));
    const latest = [...all].sort(newestFirst("updatedAt"))[0];
    return { current: view(called[0]) ?? null, latest: view(latest) ?? null };
}
