// Entry point: prepares storage, wires routes, starts the web server.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import express from "express";
import { kschema } from "@keshavsoft/kschema";

import config from "./config.json" with { type: "json" };
import setupRoutes from "./src/routes.js";
import { attachRealtime } from "./src/realtime.js";
import { getDisplayState } from "./src/appointmentService.js";

const ROOT = import.meta.dirname; // folder of this file, so `node` works from anywhere

// kschema reads/writes "<DataPath>/<table>.json". Absolute paths keep that
// independent of the folder the server is started from.
const dataPath = path.join(ROOT, config.DataPath);
const schemaPath = path.join(ROOT, config.SchemaPath);

// kschema can read a missing file (returns []) but cannot create the folder.
fs.mkdirSync(dataPath, { recursive: true });

kschema.loadConfig({ DataPath: dataPath, SchemaPath: schemaPath });

const app = express();

// Express and WebSocket share one HTTP server (same port).
const server = http.createServer(app);
const realtime = attachRealtime(server, getDisplayState);
setupRoutes(app, ROOT, realtime);

const PORT = Number(process.env.PORT) || 3000;
server.listen(PORT, () => {
    console.log(`Server running:          http://localhost:${PORT}`);
    console.log(`  Doctor (plain HTML):   http://localhost:${PORT}/plain/`);
    console.log(`  Doctor (KeshavSoft UI): http://localhost:${PORT}/ks/`);
    console.log(`  Display screen:        http://localhost:${PORT}/display.html   (open as many as you like)`);
});
