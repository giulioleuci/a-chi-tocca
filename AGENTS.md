# Project rules

- The app is an Expo (React Native) phone app under `expo/`, not Kotlin/Jetpack Compose: Lovable cannot build native Kotlin projects, and the user approved Expo instead.
- All data stays on the device: one store in `expo/lib/store.ts`, saved to AsyncStorage on every change. No backend and no network calls, because the app must work fully offline. (Dexie/IndexedDB does not exist on a phone.)
- Draw logic is pure TypeScript in `expo/lib/domain/` with no React Native imports, so `bun test` can cover every rule; add a test there for each rule change.
- Every UI string comes from `expo/lib/language/it.json` through `useTranslation` (`expo/lib/i18n.ts`); Italian, sentence case. Never hardcode text in a screen.
- User input and backup files are validated with the zod schemas in `expo/lib/schemas.ts`; forms use react-hook-form with the zod resolver.
- Classes, subjects and students that have calls in the log are soft-deleted (`deletedAt`), so the log stays readable.
- Notifications to the user go through the app's toast (`useToast`), with Undo for routine actions; rare irreversible actions go through the `conferma` sheet. (sonner and shadcn/ui are web-only.)
- Tests run with `bun test` from `expo/`, never vitest or jest; typecheck with `tsgo --noEmit`.
