# Foundation 0.0
- Three.js world with 300m test valley and WebGL renderer; simplified CPU fallback when WebGL unavailable.
- Rapier fixed 60 Hz world, four-wheel raycast, per-wheel grip, braking, steering, surface drag, dynamic crates and collision.
- Original procedural low-poly vehicle and landscape. Visual lake, not hydrodynamic simulation.
- Chase, forward and distant cameras; touch controls; map and telemetry.
- Build passes. Standalone Rapier acceleration test: 17.32m forward displacement, all 4 contacts after 240 ticks.
- Cloud browser WebGL disabled. CPU fallback implemented for this environment.
- Not yet built: network, character/boarding, campsite, terrain deformation, full water physics, full density/world streaming, permanent saves. Full 0.1 acceptance suite not complete.
- Next: validate suspension and terrain, refine geometry and controls, add automated benchmarks.

- Browser fallback smoke test: vehicle moved under W, dashboard showed D and 3 km/h; all four wheel contacts and live suspension values confirmed. CPU renderer ~21 FPS in cloud browser, not a reference performance benchmark. GPU mode unverified in cloud environment.

- Publishing: Site registered, but Git push halted due to TLS certificate-chain validation failure. No live deployment verified.
