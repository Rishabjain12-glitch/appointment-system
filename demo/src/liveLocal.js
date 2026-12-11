// Stand-in for the WebSocket in the live demo.
// A static page has no server that can push messages, so tabs of the SAME
// browser talk to each other through a BroadcastChannel instead.
const channel = (() => {
    try { return new BroadcastChannel("appointment-demo-live"); } catch { return null; }
})();

const listeners = new Set();
channel?.addEventListener("message", (event) => listeners.forEach((fn) => fn(event.data)));

export const send = (message) => { try { channel?.postMessage(message); } catch { /* ignore */ } };
export const listen = (fn) => listeners.add(fn);
