# Wild Terrain — Foundation 0.0
Temporary title. Original browser 3D off-road/camping project. This is a local physics foundation, not a multiplayer release.

## Run locally
- Node.js 22+ recommended.
- `npm ci` then `npm run build`.
- Serve `dist/` with any static web server, e.g. `python3 -m http.server 8000 -d dist` and visit http://localhost:8000.
- The included dist/ is the verified build; it can be served immediately without installing dependencies.

WASD / arrows: drive. Space: brake. C: camera. R: reset. T: physics telemetry. Touch controls available on mobile.
If WebGL is unavailable, a simplified software-rendered 3D view uses the same physics, at reduced visual detail and performance. 
See PROGRESS.md and docs/ for the constitution and test status.
