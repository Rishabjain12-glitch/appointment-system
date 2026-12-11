// The ONLY file that talks to kschema (the JSON storage).
// Routes call these functions; they never touch the JSON file directly.
import { kschema } from "@keshavsoft/kschema";

const TABLE = "appointments";
export const STATUSES = ["Waiting", "Called", "Completed"];

// An error that carries the HTTP status the route should answer with.
export class AppError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const table = () => kschema.table(TABLE);
const now = () => new Date().toISOString();

/** All appointments, in queue order (appointment number 1, 2, 3...). */
export function listAppointments() {
    return [...table().query.findAll()].sort((a, b) => a.pk - b.pk);
}

/**
 * Registers a patient. kschema gives the next appointment number (pk = biggest + 1)
 * and checks the schema rules (name required, mobile = 10 digits).
 */
export function registerAppointment({ name, mobile } = {}) {
    const time = now();
    try {
        return table().mutate.insertWithChecks({
            name: String(name ?? "").trim(),
            mobile: String(mobile ?? "").trim(),
            status: "Waiting", // set here: kschema does not apply schema defaults
            createdAt: time,
            updatedAt: time
        });
    } catch (err) {
        throw new AppError(400, err.message.replace(/^Insert failed \[\w+\]: /, ""));
    }
}

/** Changes the status of one appointment. The Call button sends "Called". */
export function updateStatus(pkFromUrl, status) {
    // URL values are text ("3"); kschema compares pk with ===, so convert to a number.
    const pk = Number(pkFromUrl);
    if (!Number.isInteger(pk)) throw new AppError(400, "Appointment number must be a number");
    if (!STATUSES.includes(status)) {
        throw new AppError(400, `Status must be one of ${STATUSES.join(", ")}`);
    }

    const existing = table().query.findByPk(pk);
    if (!existing) throw new AppError(404, `Appointment ${pk} not found`);

    // kschema's update re-validates every required field, so send the full
    // record (minus pk, which it protects itself), not just the status.
    const { pk: _pk, ...rest } = existing;
    return table().mutate.updateWithChecks(pk, { ...rest, status, updatedAt: now() });
}

/**
 * What the display screen needs:
 *  - current: the most recently updated appointment that is "Called"
 *  - latest:  the most recently updated appointment of any status
 * Mobile numbers are left out on purpose: the display is public.
 */
export function getDisplayState() {
    const newestFirst = [...table().query.findAll()]
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));

    const publicView = (a) => a && { pk: a.pk, name: a.name, status: a.status, updatedAt: a.updatedAt };

    return {
        current: publicView(newestFirst.find((a) => a.status === "Called")) ?? null,
        latest: publicView(newestFirst[0]) ?? null
    };
}
