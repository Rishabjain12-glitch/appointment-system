// Small helper shared by every page: one place that knows the server's URLs.

async function request(url, options = {}) {
    const res = await fetch(url, {
        ...options,
        headers: { "Content-Type": "application/json" }
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
    return body;
}

export const api = {
    list: () => request("/api/appointments"),

    register: (name, mobile) => request("/api/appointments", {
        method: "POST",
        body: JSON.stringify({ name, mobile })
    }),

    setStatus: (pk, status) => request(`/api/appointments/${pk}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status })
    }),

    display: () => request("/api/display")
};

/** Hooks the registration form (same form on both doctor pages). */
export function setupRegisterForm({ onRegistered }) {
    const form = document.getElementById("register-form");
    const message = document.getElementById("message");

    const show = (text, kind = "") => {
        message.textContent = text;
        message.className = `message ${kind}`;
    };

    form.addEventListener("submit", async (event) => {
        event.preventDefault(); // stay on the page instead of a full reload
        const name = form.elements.name.value;
        const mobile = form.elements.mobile.value;
        try {
            const created = await api.register(name, mobile);
            show(`Registered ${created.name} — appointment #${created.pk}`, "ok");
            form.reset();
            form.elements.name.focus();
            await onRegistered();
        } catch (err) {
            show(err.message, "error");
        }
    });

    return { show };
}
