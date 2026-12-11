# Quality refinement — 2026-12-11

Preview only; main remains d33ac5c4279987c25953dd9730ea6c9ef1956bd2. Two new team members and copy fixes remain from the prior commit. Circular static shell matches the interactive stage footprint; preserve chosen mode, prepare flat first, defer WebGL until visible, avoid automatic WebGL on slow/data-saving connections, limit idle rendering to ~30fps, keep reduced motion and explicit controls. Explicit Spanish link works without cookies, rejected Accept-Language values are ignored. Accessible skip link and focus refinements. No changes to external delivery API, payment, booking, or existing portfolio approvals. Performance gains must be measured in browser; no claimed Lighthouse improvement without measurements.

Full TypeScript check found an existing unsafe listener cast in the workflow approval. Replaced it with a typed cleanup handler and stopped stale animation callbacks after each completed step. Typecheck is now mandatory before deployment.
