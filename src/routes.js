// The URLs the browser can call. Each route only translates HTTP <-> service calls.
import path from "node:path";
import express from "express";
import * as service from "./appointmentService.js";

// Runs a service function and turns its result (or error) into a JSON response.
const respond = (res, work, okStatus = 200) => {
    try {
        res.status(okStatus).json(work());
    } catch (err) {
        res.status(err.status ?? 500).json({ error: err.message });
    }
};

export default function setupRoutes(app, root) {
    app.use(express.json()); // turns JSON request bodies into req.body

    // Pages, CSS and browser JS.
    app.use(express.static(path.join(root, "Public")));

    // Version B loads json-to-dom-table straight from node_modules through an
    // import map (see Public/ks/index.html), so the package folder is served too.
    app.use("/node_modules", express.static(path.join(root, "node_modules")));

    app.get("/api/appointments", (req, res) =>
        respond(res, () => service.listAppointments()));

    app.post("/api/appointments", (req, res) =>
        respond(res, () => service.registerAppointment(req.body), 201));

    app.patch("/api/appointments/:pk/status", (req, res) =>
        respond(res, () => service.updateStatus(req.params.pk, req.body?.status)));

    app.get("/api/display", (req, res) =>
        respond(res, () => service.getDisplayState()));
}
