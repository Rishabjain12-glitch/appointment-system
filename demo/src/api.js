// Same shape as Public/js/api.js; calls the in-browser stand-in instead of fetch().
import * as server from "./fakeServer.js";
const call = (fn) => new Promise((resolve, reject) => { try { resolve(fn()); } catch (e) { reject(e); } });

export const api = {
    list: () => call(() => server.listAppointments()),
    register: (name, mobile) => call(() => server.registerAppointment({ name, mobile })),
    setStatus: (pk, status) => call(() => server.updateStatus(pk, status)),
    display: () => call(() => server.getDisplayState())
};
export const resetDemo = server.resetDemo;

export function setupRegisterForm(root, { onRegistered }) {
    const form = root.querySelector("form");
    const message = root.querySelector(".message");
    const show = (text, kind = "") => { message.textContent = text; message.className = `message ${kind}`; };
    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        try {
            const created = await api.register(form.elements.name.value, form.elements.mobile.value);
            show(`Registered ${created.name} — appointment #${created.pk}`, "ok");
            form.reset(); form.elements.name.focus();
            await onRegistered();
        } catch (err) { show(err.message, "error"); }
    });
    return { show };
}
