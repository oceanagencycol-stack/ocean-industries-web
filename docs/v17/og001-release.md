# OG-001 release notes / rollback
Public preview only. No production merge or provider activation yet.

- All browser changes are scoped to the gadget ([data-og]) and the old innovation initializer; no global stylesheet, nav, footer, HTML, or other product changes.
- 3D lazy loads on approach. 2D circular interactive canvas is used when data saver or WebGL is unavailable; original illustration remains the last fallback and can be selected manually.
- Three locales: ES / EN / simplified ZH. Voice sample uses the device speech synthesizer and is explicitly identified as such. Real phone agent uses ElevenLabs with per-language presets.
- The public PDF is fictional; quote and meeting minutes are generated in all three languages. Chinese uses the standard CID CJK font, so validate visual output in target PDF viewers.
- Real external actions default OFF. Configure server-only variables for a separate demo Redis, Resend, Telnyx Verify and dedicated SIP line. Do not reuse the physical gadget's assigned phone number. See lib/gadget-public.js capabilities() for exact keys. Validate the language override permission, recipient ownership and live delivery before enabling.
- To hide 3D: VITE_OG_DEMO=0 then rebuild; to disable real actions: GADGET_DEMO_ENABLED=0 and redeploy. For rollback: revert the gadget PR (not the entire main branch) or use the preceding Vercel production deployment if necessary. Preserve concurrent Claude commits.
- Release gates: build and tests, browser visual/interaction smoke ES/EN/ZH at desktop and mobile, context-loss fallback, real provider tests with a consenting owned destination. No claim of completed live tests before evidence.
