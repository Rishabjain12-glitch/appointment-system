# Live demo build

`src/` is a browser-only copy of the app used for the live demo link.
`fakeServer.js` follows the same rules as `src/appointmentService.js`
(auto-numbering, a 10-digit mobile number, three statuses) but saves to `localStorage`.
The other files mirror `Public/`. It was bundled into one HTML page with esbuild
(a build-time tool only; the real app does not use it).
