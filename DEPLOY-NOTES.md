# XO Playbook 2.0.0 — Game Day Edition

Static website for xoplaybook.com. Deploy the whole commit together. The Firebase
project, production hostname, roles, playbook paths, and legacy view links are
unchanged. This release does not migrate or overwrite existing team data.

- A larger drawing field with a compact tool dock, one-tap Notes, and visible Undo.
- Play replay controls: pause, seek, replay, and half speed.
- Unsynced play changes are kept in a device-only draft scoped to the signed-in coach,
  playbook, formation, and play. Saves show whether the cloud acknowledged the change.
  Editing across devices is not an offline co-editing workflow. Review interrupted
  drafts before syncing. Avoid saving drafts or Game Day sheets on shared devices.
- Position view with coach-entered cues; existing plays still open as full diagrams.
- Create linked variations in the same formation. The source and first variation
  are linked in a single write batch and existing routes are copied, not redrawn.
- From Pro Call Sheet, open Game Day, filter by situation, and print up to 18 wristband
  calls with the same numbers. Save a specific deck on the device before leaving Wi-Fi.
  Reopen via Offline Game Day using the same persisted coach sign-in. A saved deck
  is a snapshot; save a new copy after editing calls. Sign-out clears the current UI.
- No-account 8-man demo for coaches, players, and parents.
- App shell and exact Firebase SDK modules can be cached; the service worker does
  not cache Firestore/Auth responses or other websites' resources.

Validation: `node --test *.test.mjs tests/*.test.mjs`. Browser smoke checks can use
a local fixture with synthetic plays and a stubbed Firestore; do not test saves in
a real team book. After deployment, verify the public launch and demo and then
check live coach sign-in, an existing player code, and a cold offline launch on a
trusted device with a saved Game Day deck.
