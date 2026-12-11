// The URLs the browser can call. Each route only translates HTTP <-> service calls.
import path from "node:path";
import express from "express";
import * as service from "./appointmentService.js";

// Runs a service function and turns its result (or error) into a JSON response.
// `afterSuccess` runs only when the work succeeded (used to notify live screens).
const respond = (res, work, okStatus = 200, afterSuccess = () => {}) => {
    try {
        const result = work();
        res.status(okStatus).json(result);
        afterSuccess(result);
    } catch (err) {
        res.status(err.status ?? 500).json({ error: err.message });
    }
};

export default function setupRoutes(app, root, realtime) {
    app.use(express.json()); // turns JSON request bodies into req.body

    // Pages, CSS and browser JS.
    app.use(express.static(path.join(root, "Public")));

    // Version B loads json-to-dom-table straight from node_modules through an
    // import map (see Public/ks/index.html), so the package folder is served too.
    app.use("/node_modules", express.static(path.join(root, "node_modules")));

    app.get("/api/appointments", (req, res) =>
        respond(res, () => service.listAppointments()));

    app.post("/api/appointments", (req, res) =>
        respond(res, () => service.registerAppointment(req.body), 201,
            () => realtime.publish()));

    app.patch("/api/appointments/:pk/status", (req, res) =>
        respond(res, () => service.updateStatus(req.params.pk, req.body?.status), 200,
            () => realtime.publish()));

    // Kept as a fallback: used while a WebSocket is not connected.
    app.get("/api/display", (req, res) =>
        respond(res, () => service.getDisplayState()));
}
