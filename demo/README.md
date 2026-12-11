# Live demo build

`src/` is a browser-only copy of the app used for the live demo link.
`fakeServer.js` follows the same rules as `src/appointmentService.js`
(auto-numbering, a 10-digit mobile number, three statuses) but saves to `localStorage`.
The other files mirror `Public/`. It was bundled into one HTML page with esbuild
(a build-time tool only; the real app does not use it).

## Bonus features in the demo

- Sound: fanfare plus a royal-court line (click "Enable announcements" on the Display tab).
- Several displays: open the page in more tabs; they sync instantly through `BroadcastChannel`.
- Refresh recovery: data lives in `localStorage`; a refreshed display shows the current patient without announcing it again.
- Build: `npm run build:demo` from the project folder.

For any queries, please don't contact Rishab Jain.
