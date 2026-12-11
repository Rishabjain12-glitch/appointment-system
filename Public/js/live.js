// Keeps one WebSocket open to the server and survives network trouble.
//   - Reconnects by itself (waits 0.5 s, then 1 s, 2 s ... up to 5 s).
//   - While the socket is down, falls back to asking /api/display every 3 s,
//     so a screen never freezes. (This is the "basic polling" from the first draft.)
//   - Every reconnect gets a fresh "state" from the server, which is what
//     restores the screen after a browser refresh or a server restart.

const POLL_MS = 3000;

export function connectLive({ role, name, onState, onScreens = () => {}, onStatus = () => {} }) {
    let socket = null;
    let retryMs = 500;
    let pollTimer = null;

    const url = () => {
        const scheme = location.protocol === "https:" ? "wss" : "ws";
        const wanted = typeof name === "function" ? name() : name;
        const nameQuery = wanted ? `&name=${encodeURIComponent(wanted)}` : "";
        return `${scheme}://${location.host}/ws?role=${role}${nameQuery}`;
    };

    function startPolling() {
        if (pollTimer) return;
        const poll = async () => {
            try {
                const res = await fetch("/api/display");
                if (res.ok) onState(await res.json());
            } catch { /* server unreachable: keep trying */ }
        };
        poll();
        pollTimer = setInterval(poll, POLL_MS);
    }
    function stopPolling() {
        clearInterval(pollTimer);
        pollTimer = null;
    }

    function open() {
        socket = new WebSocket(url());

        socket.onopen = () => {
            retryMs = 500;
            stopPolling();
            onStatus("live");
        };

        socket.onmessage = (event) => {
            let message;
            try { message = JSON.parse(event.data); } catch { return; }
            if (message.type === "state") {
                onState(message);
                onScreens(message.screens ?? []);
            } else if (message.type === "screens") {
                onScreens(message.screens ?? []);
            }
        };

        socket.onclose = () => {
            onStatus("offline");
            startPolling();
            setTimeout(open, retryMs);
            retryMs = Math.min(retryMs * 2, 5000);
        };
    }

    onStatus("connecting");
    open();
}
