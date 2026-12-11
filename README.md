# Appointment Registration & Notification System

A small clinic app: the doctor registers patients and calls them in, and a waiting-room screen shows who is being called.

- **Backend:** Node.js + Express
- **Storage:** a JSON file, through KeshavSoft's `@keshavsoft/kschema`
- **Frontend:** plain HTML, CSS and JavaScript, in **two versions** of the doctor page:
  - **Version A (`/plain/`)**: the appointments table is built with plain JavaScript.
  - **Version B (`/ks/`)**: the appointments table is built with KeshavSoft's `json-to-dom-table`.
- **Sync:** the display page asks the server every 2 seconds (HTTP polling).

**Live demo:** https://rishabjain12-glitch.github.io/appointment-system/: the same screens and rules, running fully in the browser (see `demo/`). The demo keeps data in your browser's storage instead of the JSON file, because a static page can't run Node.js. The real app is the Node.js server below.

---

## Setup and run

Requirements: Node.js 20.10 or newer (22 recommended), npm, Git.

```bash
git clone <your-repo-url>
cd appointment-system
npm install
npm start
```

On macOS you can also double-click **`start.command`**. It installs packages on the first run, starts the server and opens your browser.

Then open:

| Page | URL |
|---|---|
| Home | http://localhost:3000/ |
| Doctor, Version A (plain) | http://localhost:3000/plain/ |
| Doctor, Version B (KeshavSoft UI) | http://localhost:3000/ks/ |
| Display screen | http://localhost:3000/display.html |

Use another port with `PORT=4000 npm start` (macOS/Linux) or `set PORT=4000 && npm start` (Windows cmd).
Appointments are saved in `Data/appointments.json`. The file is created automatically; delete it to start fresh.

---

## Features

**Doctor page (both versions)**
- Register a patient with name and mobile number.
- The appointment number is generated automatically (1, 2, 3...).
- Records are saved to a JSON file.
- The page lists all registered appointments.
- **Call** sets an appointment to *Called*; **Complete** sets *Completed*; **Reset** sets it back to *Waiting*.
- The server checks the data: the name is required, the mobile must be exactly 10 digits, and the status must be Waiting, Called or Completed.

**Display page**
- Shows the currently called appointment (number and name).
- Shows the latest status change (for example "#1 Asha Verma: Completed").
- Updates **instantly** (WebSocket) when the doctor calls someone, with no refresh needed.
- Mobile numbers are never sent to the display, because that screen is public.

---

## KeshavSoft libraries used

| Package | Version | Used for | Where |
|---|---|---|---|
| [`@keshavsoft/kschema`](https://github.com/keshavsoft/kschema) | 1.18.1 | JSON-file CRUD: insert with auto-numbering, find, update, schema validation | `src/appointmentService.js`, `Config/Schemas/appointments.json` |
| [`json-to-dom-table`](https://github.com/keshavsoft/json-to-dom-table) | 21.1.4 | Builds the appointments table and its row buttons in Version B | `Public/ks/` |
| [`@keshavsoft-org/express-todo`](https://github.com/keshavsoft/express-todo) | (reference only) | Its `simpleWithCrud` template showed KeshavSoft's standard setup (Express + kschema, `config.json` with `DataPath`/`SchemaPath`, `Config/Schemas/`, `Public/`). This project follows that layout. | project structure |

`json-to-dom-table` brings in its own KeshavSoft dependencies (`@keshavsoft/json-to-tag`, `declarative-spec`, `dom-primitive-*`, `json-renderers-build-table` and others: 22 packages, so 23 entries in the import map with the table itself). They load in the browser through the import map in `Public/ks/index.html`.

Considered but not used:
- `json-to-dom-form`: the registration form has only two fields, so plain HTML is shorter and easier to explain.
- The hosted CDN builds (`keshavsoft.github.io/.../dist/v5`) are older than the npm release (v21), so this project serves the npm version itself.
- No KeshavSoft package handles server-to-browser sync. `monaco-json-studio-preview` uses `BroadcastChannel`, which only works between tabs of one browser, so a separate display screen can't use it. This project uses polling instead.

### Bonus features (all four are done)

| Bonus | How it works |
|---|---|
| **WebSocket real-time updates** | The server (`src/realtime.js`) keeps a WebSocket at `/ws`. After every change it sends the new display state to every open page, so a call shows up in about 5-15 ms. If the connection drops, the page shows "Connection lost: retrying…", reconnects with a growing delay (0.5 s up to 5 s) and polls `/api/display` every 3 s meanwhile. |
| **Audio announcements** | When a *new* call arrives, a screen that has sound enabled plays a synthesized drum-and-horn fanfare (Web Audio) and then speaks a royal-court line in a deep, slow voice (browser speech synthesis), for example "Hear ye, hear ye! Appointment number 3. Meera Nair. The healer awaits thee. Come forth!". Browsers only allow sound after a click, so each display has an **Enable announcements** button and a **Test sound** button. |
| **Multiple display screens** | Open `/display.html` as many times as you like (other rooms, other devices on the same network). Each one gets a name (`?screen=Reception` or "Screen 1, 2…"), all update together, and the doctor page shows "N display screens connected: names". |
| **Refresh recovery** | A refreshed or newly opened display receives the current state on connect and shows the current appointment straight away. It does **not** announce it again, because only a call newer than the one it already knows counts as new. The screen name is kept in `sessionStorage`. |

**About the "Bahubali" voice.** The announcements use an original epic royal-court style (a war drum, a horn, and lines such as "Hear ye, hear ye!"). No audio, music, voice or dialogue from the film is used, because that material is copyrighted. The tone comes from the wording, the fanfare, and a slow, low-pitched voice (rate 0.82, pitch 0.55). Which voices exist depends on the browser and operating system; some browsers ignore pitch.

Where the bonus code lives:
- `src/realtime.js`: WebSocket server, screen list, heartbeat (ping every 25 s), 1 KB message limit, screen names cleaned to letters, digits, space and `_ . -` (max 30).
- `Public/js/live.js`: browser connection with reconnect and polling fallback.
- `Public/js/announce.js`: fanfare, voice choice and the royal-court lines.
- `Public/js/doctorLive.js`: the "Live" dot and screen list on the doctor pages.

### Other dependencies

| Package | Why |
|---|---|
| `express` | The web server. KeshavSoft's own CRUD template (`express-todo simpleWithCrud`) uses Express with kschema, so it's the KeshavSoft-standard choice. It provides static files, JSON body parsing and routing in a few readable lines. |
| `ws` | The WebSocket server for the real-time bonus. I searched npm for KeshavSoft packages (about 228) and found none for WebSockets, so a small, well-known library was needed. `ws` has no dependencies of its own and is the usual choice with Express. The browser side uses the built-in `WebSocket`. |

No other third-party packages are used. The sounds use the browser's built-in Web Audio and speech synthesis.

---

## What I found while integrating KeshavSoft libraries

**kschema**
1. **The README is out of date.** It shows `users.insert()` and `loadConfig({ dataPath })`. The real v18 API is `table.mutate.insertWithChecks()`, `table.query.findAll()` and so on, and the config keys are `DataPath` and `SchemaPath`.
2. **The primary key must be named `pk`.** `updateBase` looks for `r.pk === pk`. Because it uses `===`, the text `"3"` from a URL never matches the number `3`, so the service converts it with `Number()`.
3. **Update re-validates the whole record.** A status-only update fails with "name is required". The service reads the existing record and sends it back complete, with the new status.
4. **Schema defaults are not applied**, so the service sets `status: "Waiting"` itself.
5. **It can't create the data folder** (it can read a missing file, though). `app.js` creates it at startup.
6. **Required fields use `isInput: true`**, not `required: true`. Types are `"text"`/`"number"`, as in the express-todo template schemas.

**json-to-dom-table**
1. **Bare package names.** Its code imports `json-renderers-build-table` and similar names, which a browser can't resolve. The fix is an import map plus Express serving `node_modules`.
2. **Valid render types** are the keys in `declarative-definitions` (`simple`, `withFooter`, `full`...), not `tableSimple`.
3. **Headings are the column keys.** There is no separate title option, so rows are mapped to the keys `No.`, `Name`, `Mobile` and `Status`.
4. **The three row buttons have fixed labels** (show/edit/delete). They're reused as Call/Complete/Reset and relabelled after each draw. `onDelete` returns `false` so the table doesn't remove the row itself.
5. **It outputs Bootstrap class names.** Instead of loading Bootstrap, `style.css` styles those class names, so both versions share one look.
6. **Limitation compared with Version A:** buttons can't be disabled per row, and the status can't be shown as a coloured chip. Version A shows only the buttons that make sense for each row; in Version B the server still rejects invalid input.

---

## Architecture

```
 Browser                               Server (Node.js)                     Disk
 ───────                               ────────────────                     ────
 Doctor page (A or B) ──fetch──▶  src/routes.js  ──▶ src/appointmentService.js ──▶ kschema ──▶ Data/appointments.json
                                         │ after each change
 Display page(s) ◀── WebSocket /ws ── src/realtime.js ◀┘   (state + screen list pushed to every page)
                  └─ fallback: GET /api/display every 3 s while disconnected
```

- **`src/realtime.js`** shares the same HTTP server as Express and pushes `state` and `screens` messages. Mobile numbers are never in them.

- **`app.js`** prepares storage (creates `Data/`, gives kschema absolute paths), sets up routes and starts the server.
- **`src/routes.js`** only translates HTTP to service calls and turns errors into JSON (`400`, `404`).
- **`src/appointmentService.js`** is the only file that talks to kschema. If the storage library changes, only this file changes.
- **`Public/js/api.js`** is the only browser file that knows the server URLs, and it's shared by all pages.

### API

| Method & URL | Body | Result |
|---|---|---|
| `GET /api/appointments` | none | All appointments, in number order |
| `POST /api/appointments` | `{ "name", "mobile" }` | `201` + the new appointment (with `pk` = appointment number) |
| `PATCH /api/appointments/:pk/status` | `{ "status": "Waiting" \| "Called" \| "Completed" }` | The updated appointment |
| `GET /api/display` | none | `{ current, latest }` for the display screen |

### Data (`Data/appointments.json`)

```json
{ "pk": 1, "name": "Asha Verma", "mobile": "9876543210", "status": "Called",
  "createdAt": "2026-12-12T04:30:00.000Z", "updatedAt": "2026-12-12T04:35:10.000Z" }
```

- `pk` is the appointment number: kschema takes the largest existing number and adds 1.
- `updatedAt` drives the display. **current** is the newest record with status `Called`, and **latest** is the newest record overall.
- If a patient is called while another is still *Called*, the display shows the newer one. The older one stays *Called* until the doctor completes or resets it, so no status changes without the doctor's click.

### Project structure

```
appointment-system/
├── app.js
├── start.command                     macOS double-click starter
├── demo/                             in-browser version used for the live demo (npm run build:demo)
├── docs/index.html                   copy of the demo, served by GitHub Pages
├── config.json                       kschema DataPath / SchemaPath
├── Config/Schemas/appointments.json  field rules
├── Data/appointments.json            created at runtime
├── src/
│   ├── appointmentService.js
│   ├── realtime.js                   WebSocket server
│   └── routes.js
└── Public/
    ├── index.html                    links to all pages
    ├── display.html
    ├── css/style.css
    ├── js/api.js, js/display.js, js/live.js, js/announce.js, js/doctorLive.js
    ├── plain/index.html, plain/doctor.js   Version A
    └── ks/index.html, ks/doctor.js         Version B
```

---

## Known limits

- Speech voices depend on the browser and operating system. Sound needs one click per display screen (a browser rule).
- The live demo page is not the real server: it runs in the browser, keeps data in `localStorage`, and tabs talk through `BroadcastChannel`, so it only syncs tabs of the same browser.
- `/node_modules` is served publicly so Version B can load its packages. That's fine on a local machine; a production build would bundle only the needed files.
- kschema writes the whole file on each change. That's fine for one clinic's queue, but not for many users at once.

## Screenshots

See `screenshots/`: `doctor-plain.png`, `doctor-keshavsoft.png`, `display.png`.

---

For any queries, please don't contact Rishab Jain.
