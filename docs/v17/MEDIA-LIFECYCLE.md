# Media lifecycle — release 2026-12-12

## Scope
Preserve the approved Faro composition and adaptive mobile experience. Stop active audio on external navigation, history traversal, pagehide and when the compact section leaves the viewport. Remove intro-only global gesture listeners, cancel stale fades, release intro on backgrounding, and expose explicit 3D retry after GPU context loss. No changes to providers, client data, domains, dependencies or approved visual design.

## Acceptance evidence
Tested source: b188eb0866b19c9a5ed776a131bf37dacdefff4d.
- Vercel preview: dpl_6hCHB8y1fwkuRiYcUnNamfG2Ptd1, READY.
- Build and TypeScript succeeded; 12 Gadget + 22 editorial automated tests passed, zero failed.
- Chromium: Faro navigation stops playback in ES (390px), EN (1440px), ZH (375px); forced WebGL context loss returns to interactive 2D with retry; intro skip releases scroll. Five functional checks passed.
- Remaining validation: physical iPhone/Safari and field Core Web Vitals. No claim of complete browser coverage.

## Release and rollback
Juan authorized production publication on 2026-12-12. Merge via reviewed branch, verify production READY and official domain in all three locales. Previous production: 5729119452653da5252d5d3f6807c1f0351a2eab / dpl_A1Fw5omc1PqTkzmccKqjjnA37KNK. Keep it available for rollback; if reverting, reconcile main before subsequent publication.

## Separate projects
The 332 4th Street SE project is not part of this release. Its source repository is inaccessible via the current GitHub connection. Do not patch minified deployment files or claim the property has been fixed.
