This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

This app does **not** use Expo Router. Navigation is a small custom stack-per-tab in `App.tsx`:

- Routes are typed in `src/nav.tsx` (`Route` union). Screens call `useNav()` → `push`, `pop`, `replace`, `setTab`.
- The Android back button is handled with `BackHandler` in `App.tsx`. A screen with unsaved changes sets `LeaveGuard.current`.
- Bottom sheets are React Native `Modal`s (`Sheet` in `src/ui.tsx`).

## App structure

- `src/types.ts` – data model. `src/seed.ts` – preloaded Tamil & North Indian dishes and combos.
- `src/store.tsx` – one JSON blob in AsyncStorage (`mealplanner:v1`). All data stays on the phone.
- `src/logic.ts` – dates, recent/suggested dishes, combo helpers.
- `src/screens/*` – Week, Day, Plate builder & combo editor, Recipes directory (`Directory.tsx`), Add/Edit dish with optional recipe (`DishEdit.tsx`), recipe view, Groceries, Settings.
- Each main meal has its own "General" section (`gen_b`, `gen_l`, `gen_d`) for dishes saved without a section. `migrate()` in `src/seed.ts` upgrades data saved by older versions.

## Building the APK

No EAS. The APK is built with Gradle:

- CI: `.github/workflows/android-apk.yml` builds on every push to `main`; download the APK from the run's artifacts.
- Locally: `npx expo prebuild --platform android` then `cd android && ./gradlew assembleRelease` (needs JDK 21, plus JDK 17 for the Gradle toolchain, and the Android SDK).
- The release build is signed with the standard debug keystore that prebuild generates, so every build can update the installed app.

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
