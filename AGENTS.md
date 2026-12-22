# Project rules

- The app is an Expo (React Native) phone app under `expo/`, not Kotlin/Jetpack Compose: Lovable cannot build native Kotlin projects, and the user approved Expo instead.
- All data stays on the device: one store in `expo/lib/store/` (`core` holds and saves it, one file per area changes it; screens import from `@/lib/store`), saved to AsyncStorage on every change. No backend and no network calls, because the app must work fully offline. (Dexie/IndexedDB does not exist on a phone.)
- Draw logic is pure TypeScript in `expo/lib/domain/` with no React Native imports, so `bun test` can cover every rule; add a test there for each rule change.
- Every UI string comes from `expo/lib/language/it.json` through `useTranslation` (`expo/lib/i18n.ts`); Italian, sentence case. Never hardcode text in a screen.
- User input and backup files are validated with the zod schemas in `expo/lib/schemas.ts`; forms use react-hook-form with the zod resolver.
- Classes, subjects and students that have calls in the log are soft-deleted (`deletedAt`), so the log stays readable.
- Notifications to the user go through the app's toast (`useToast`), with Undo for routine actions; rare irreversible actions go through the `conferma` sheet. (sonner and shadcn/ui are web-only.)
- Tests run with `bun test` from `expo/`, never vitest or jest; typecheck with `bun run typecheck`.
- A routine change runs through `useUndoable` (`expo/lib/undo.ts`), which shows the Undo toast; never repeat the snapshot/restore steps in a screen.
- A list (`PoolState`) holds many rounds (`Cycle`), several active at once, and `current` names the one in use. Every change to rounds goes through the pure functions in `expo/lib/domain/cycles.ts`, which keep one active round selected at all times.
- Colours the teacher can pick live in `accents` in `expo/lib/theme.ts`; components read them with `useThemeColors`, and the root layout passes them to NativeWind as CSS variables.
- Every full page lives inside a tab's stack under `expo/app/(tabs)/` (`(home)`, `classi`, `storico`), so the tab bar never disappears and back returns to the page before; a page reached from two tabs gets a one-line re-export in the second tab. Only short tasks open as sheets from the root stack.
- After any change to the app that shows on screen, regenerate the README images before committing: build and install the app on an Android emulator, run `docs/screenshots.sh`, look at every image, and update the README text and captions if a screen or label changed.
- The look is standard Android Material 3, recorded in `DESIGN.md`: no extra theme art, custom fonts or hand-picked hex colours in screens.
- Quick view must look like the Android phone: it gets the same Material 3 colours (`expo/lib/seedScheme.ts`) and its own copies of the Android bars and controls (`components/tab-bar.web.tsx`, the non-platform files in `components/native/`); when an Android control changes, change its Quick view copy too, because the user judges the app from the preview.
