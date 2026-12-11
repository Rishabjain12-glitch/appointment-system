export const el = (tag, text = "", className = "") => {
    const n = document.createElement(tag);
    if (text !== "") n.textContent = text;
    if (className) n.className = className;
    return n;
};
