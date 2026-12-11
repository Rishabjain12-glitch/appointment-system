// Real-time updates over WebSocket (library: "ws").
//
// How it works, in plain words:
//   1. Every doctor page and every display screen opens ONE long-lived
//      connection to ws://<server>/ws and keeps it open.
//   2. When the doctor changes something, the server PUSHES a message down
//      every open connection. Nobody has to ask "anything new?" any more.
//   3. When a new connection opens, the server immediately sends the current
//      state. That is what brings a screen back after a browser refresh.
import { WebSocketServer } from "ws";

const HEARTBEAT_MS = 25000;

// Names come from the URL, so keep them short, plain and harmless.
const cleanName = (text) =>
    String(text ?? "").replace(/[^\p{L}\p{N} _.-]/gu, "").trim().slice(0, 30);

export function attachRealtime(httpServer, getDisplayState) {
    // maxPayload: this server never needs messages from browsers, so keep them tiny.
    const wss = new WebSocketServer({ server: httpServer, path: "/ws", maxPayload: 1024 });

    let nextScreenId = 1;
    const screens = new Map(); // socket -> { id, name }   (only display screens)

    const screenList = () => [...screens.values()];

    const send = (socket, message) => {
        if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(message));
    };
    const broadcast = (message, except = null) => {
        for (const socket of wss.clients) if (socket !== except) send(socket, message);
    };
    const stateMessage = () => ({ type: "state", ...getDisplayState(), screens: screenList() });

    wss.on("connection", (socket, request) => {
        const params = new URL(request.url, "http://localhost").searchParams;
        const isDisplay = params.get("role") === "display";

        socket.isAlive = true;
        socket.on("pong", () => { socket.isAlive = true; });
        socket.on("message", () => {}); // browsers have nothing to tell us
        socket.on("error", () => socket.terminate());

        if (isDisplay) {
            const id = nextScreenId++;
            screens.set(socket, { id, name: cleanName(params.get("name")) || `Screen ${id}` });
            socket.on("close", () => {
                screens.delete(socket);
                broadcast({ type: "screens", screens: screenList() });
            });
            // Everyone else learns that a new screen joined.
            broadcast({ type: "screens", screens: screenList() }, socket);
        }

        // Recovery after refresh: a new connection starts with the current truth.
        // "you" tells a display which name it got, so it can keep it after a refresh.
        send(socket, { ...stateMessage(), you: screens.get(socket) ?? null });
    });

    // Drop connections whose browser vanished (closed laptop, lost Wi-Fi).
    const heartbeat = setInterval(() => {
        for (const socket of wss.clients) {
            if (socket.isAlive === false) { socket.terminate(); continue; }
            socket.isAlive = false;
            socket.ping();
        }
    }, HEARTBEAT_MS);
    heartbeat.unref();
    wss.on("close", () => clearInterval(heartbeat));

    return {
        /** Push the latest state to every open page (doctors and displays). */
        publish() {
            broadcast(stateMessage());
        },
        screens: screenList
    };
}
