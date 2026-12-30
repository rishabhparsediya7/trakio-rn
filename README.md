# Trakio

Trakio is a split-expense app with a personal money tracker built in. You split a dinner, a trip or the rent with friends and groups, the app works out who owes whom, and you settle up. Every split also lands in your own spending, so "My money" shows what you really spent this month, your share of splits included.

This repository is the **Android app** (React Native). The API lives in a separate repository, [trakio-b](https://github.com/rishabhparsediya7/trakio-b); its README covers the server, the database and the balance engine.

- [The product](#the-product)
- [Run it locally](#run-it-locally)
- [How the app is built](#how-the-app-is-built)
- [Design system](#design-system)
- [Release to Google Play](#release-to-google-play)
- [Working on it](#working-on-it)
- [What's next](#whats-next)

## The product

**Splitting comes first, money management is a module.** Splitting brings people in (whoever owes you money has a reason to install), and tracking keeps them, because a split is already a categorised expense.

The core loop: **add an expense → people see it (or get invited) → balances update → settle up.** A feature is worth building if it shortens that loop or gives someone who isn't using the app yet a reason to join.

### Screens

| Where | What it does |
| --- | --- |
| **Home** | Your overall balance, the people behind it as "cookie" bubbles sized by amount, the one next thing to do (pay or remind), and a "My money" card. A new account gets a first-run screen instead. |
| **Groups** | Your groups with your balance in each. A group has **Expenses**, **Balances** (who owes whom, with simplify debts), **Totals** and **Chat** tabs, plus settings and members. Settle your balances to leave. Groups you left stay below active groups with read-only history. In their settings, **Delete group for me** removes the group from your list and keeps your spending in My money. |
| **Split** (the big + in the tab bar) | Amount on a keypad, what it was for, who's in (a group or people), who paid, and how: equally, exact amounts, percentages, shares or equal plus extras. Also adds a personal expense. |
| **Friends** | Everyone you share money with, friend requests, and adding people by email. People who haven't joined yet are kept as invited placeholders and review their previous expenses after signing up. |
| **Expense history** | Open an edited split and tap Expense history to see who changed what and when. Activity opens a read-only copy of deleted splits and direct splits you were removed from. |
| **Person sheet** | View balances by group, settle or start a split. Unfriend is available once the overall balance is settled and you have no common active groups. Block has no such limit in the app, but the server still refuses it in those cases until [trakio-b#16](https://github.com/rishabhparsediya7/trakio-b/issues/16) is done. Manage your blocks from Profile. |
| **Chat with a friend** | Everything between you two as a chat: their splits and payments as cards on the side of whoever paid, mixed in with device-encrypted messages, with Split, Settle and Remind at the bottom. |
| **Activity** | What happened in your groups and splits, plus your inbox (friend requests, reminders), with an unread dot on the tab. |
| **My money** | Browse monthly budgets, income and spending with the month arrows. Expenses and category details load 25 entries at a time as you scroll. PDF exports follow the selected month. Changes to budgets and limits are available in the current month. A group's CSV export is in its settings. |
| **Profile** | Name, photo, theme (System, Light or Dark), notifications, password, export, sign out. |

Payments can be undone from the snackbar for a few seconds after you settle.

## Run it locally

You need Node 18+, Yarn, Android Studio with an emulator (or a phone), and JDK 17. Only Android is worked on right now; the iOS project is kept but not tested.

1. **Start the API** first. See the backend README: `yarn db:up`, `yarn db:migrate`, `yarn dev`, and optionally `yarn seed:demo` to fill your account with demo friends, groups and splits.
2. **Install:** `yarn install` (this also applies the patches in `patches/`).
3. **Point the app at the API.** Babel reads `.env.<ENVIRONMENT>` (`.env.development` for the dev scripts, `.env.production` for release). It needs:

   | Name | What it is |
   | --- | --- |
   | `BASE_URL` | The API's address. On the Android emulator, `http://10.0.2.2:8000` reaches the backend on your Mac; on a phone, use an ngrok (or similar) URL. |
   | `GOOGLE_WEB_CLIENT_ID` | The Firebase project's web OAuth client ID, used by Google sign-in. |

   Env files are git-ignored; never commit one.
4. **Run:** `yarn start` in one terminal (Metro), then `yarn android-dev` in another.

| Script | What it does |
| --- | --- |
| `yarn start` | Metro bundler, development env, cache reset |
| `yarn android-dev` | Build and install the debug app with `.env.development` |
| `yarn android-prod` | The same against `.env.production` |
| `yarn build:ar` | Release APK |
| `yarn clean` | Clean the Gradle build and restart Metro with a fresh cache |
| `yarn lint` | ESLint |
| `yarn test` | Jest |

Google sign-in and push need `android/app/google-services.json` from the Firebase project. It is git-ignored, so copy it in by hand.

## How the app is built

React Native 0.78 (Hermes), TypeScript, React Navigation 7 (stack plus a custom tab bar), Zustand for the chat cache, Axios, Socket.IO, Firebase messaging and Notifee for push, TweetNaCl for chat encryption, react-native-svg for the shapes.

```
src/
  ui/           The design system: tokens in use, T (text), Tap, buttons, fields, Sheet,
                Snack (undo), SlideToConfirm, Icon, Cookie and Avatar, format helpers
  theme/        Colour tokens for light and dark, and the type scale
  providers/    Auth, theme (system/light/dark), the legacy theme bridge
  navigators/   authorizeStack (every signed-in route) and MainTabs (the floating tab bar)
  screens/
    home/ groups/ friends/ activity/ money/ profile/    The tabs and their pages
    split/        SplitFlow (entry, picker, how), splitMath, ExpenseDetail, ExpenseHistorySheet
    shared/       PersonSheet, NewGroupSheet, AddFriendSheet, FirstRun, look (balance colours)
    chat/         Friend chat (history + messages) and its crypto/key services
    signin/ signup/ onboarding/ otpVerification/ forgotPassword/   Signed-out flow
    action/ addExpense/       Export screen and quick add
  services/     One client per API area: splitApi, groupApi, friendsApi, activityApi,
                moneyApi, peopleApi, notificationService, api (axios with token refresh)
  hooks/        useLoad: loads on focus, reloads when you come back, pull to refresh
  store/        Zustand chat cache
  utils/        Dates, sockets, files (PDF/CSV), styles for legacy screens
  components/   Older atoms and molecules still used by the signed-out screens
```

Things worth knowing before changing code:

- **The server owns the money.** Balances are never stored or worked out on the phone; screens read them from the API. The split screen previews shares with `splitMath.ts`, which uses the same paise rounding as the server so the preview matches what gets saved.
- **Amounts are rupees as numbers with two decimals.** Any sum is done in paise (×100, round) to avoid float errors.
- **Dates come from Postgres.** Always read them with `toDate` / `timeOf` from `src/ui/format.ts`; `new Date(serverString)` gives NaN on Android for Postgres's own format. The API also sends ISO strings now, but keep using the helpers.
- **Screens refresh themselves.** Load data with `useLoad` so a list is fresh when you come back from a split or a payment.
- **One-to-one chat is encrypted on devices.** New key backups require a user-held recovery key. Older accounts are migrated when they sign in; until then their legacy backups remain server-recoverable. Someone who has never signed in has no key, so messages with them can't be sent (the history still shows splits and payments).
- **Your own avatar** always uses the same eight-scallop shape (`ME_SHAPE`); everyone else gets a shape hashed from their id.

## Design system

The redesign was made on a design canvas first (Trakio redesign: prototype, every screen in light and dark, new-user states, chat history). The app follows it closely:

- **Colour by job, not decoration:** brand blue for actions, teal when money comes to you, orange when you owe, lilac for My money. Each has a container shade and an "on" shade for text. All tokens are in `src/theme/themes.ts`; a new theme is just new data there.
- **Type:** Bricolage Grotesque for display numbers and titles, Figtree for everything else. They are static font files in `assets/fonts` and `android/app/src/main/assets/fonts` (Android picks a weight by file name).
- **Shapes:** people and categories sit in "cookies", soft scalloped shapes from `cookiePath(lobes, depth)` in `src/ui/shapes.ts`.
- **Motion:** buttons squish a little when pressed (`Tap`), sheets rise, and undo lives in a snackbar.
- New screens use `src/ui` and `useTokens()`. The old `components/` and `utils/styles.ts` remain only for the signed-out screens.

## Release to Google Play

[`.github/workflows/deploy-play.yml`](.github/workflows/deploy-play.yml) builds a signed bundle and APK, and uploads the bundle to Play. A GitHub release goes to **internal testing** and **closed testing**, where testers get it once Google has reviewed it. A pull request goes to internal testing only. Promote to production from the Play Console.

| To | Do this | Version name |
| --- | --- | --- |
| Deploy a release | [Publish a GitHub release](https://github.com/rishabhparsediya7/trakio-rn/releases/new) with a new tag like `v1.2.0` | `1.2.0` |
| Deploy a pull request | Add the `deploy:play` label | `pr12-abc1234` |
| Only build a commit | Push a tag starting with `build-`: `git tag build-login-fix && git push origin build-login-fix` | `build-login-fix` |
| Only build a pull request | Add the `build:android` label | `pr12-abc1234` |

Remove and re-add a label to run it again on newer commits. Every run keeps the APK (to install on a phone) and the bundle (for Play) for 14 days under **Artifacts** on its page in the Actions tab. This repository is public, so anyone signed in to GitHub can download them.

GitHub branches can't have labels, so tag a branch's commit or open a pull request for it. Pull requests from forks are never deployed. The version code is the workflow run number plus 100.

A pull request deploy builds the pull request merged with `main`, so it won't start while there are conflicts. Deploys run one at a time and GitHub keeps only the newest one waiting, so if yours shows as cancelled, trigger it again.

The workflow needs these repository secrets. Build-only runs don't need `PLAY_SERVICE_ACCOUNT_JSON`:

| Secret | What it is |
| --- | --- |
| `ENV_PRODUCTION` | The whole `.env.production` file. `BASE_URL` and `GOOGLE_WEB_CLIENT_ID` are required. |
| `GOOGLE_SERVICES_JSON` | The contents of `google-services.json` |
| `UPLOAD_KEYSTORE_BASE64` | The upload keystore, base64-encoded. Its key alias must be `upload`. |
| `UPLOAD_KEYSTORE_PASSWORD` | The password for the keystore and its key |
| `PLAY_SERVICE_ACCOUNT_JSON` | The JSON key of a Google Cloud service account that can release to testing tracks in the Play Console |

### First-time setup

1. Create the app in the Play Console with the package name `space.trakio.app`. The name is permanent after the first upload.
2. Create an upload key and keep a backup outside the repository:
   `keytool -genkeypair -v -storetype PKCS12 -keystore upload.keystore -alias upload -keyalg RSA -keysize 2048 -validity 10000`
3. Add every secret except the Play one (see step 5), run a build-only build, and upload its bundle to internal testing by hand. Play's API can't upload to an app that has never had a bundle.
4. Enable the Google Play Android Developer API in Google Cloud, create a service account, and invite its email in the Play Console under **Users and permissions**.
5. Add the secrets. In PowerShell, the keystore one is
   `[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\upload.keystore")) | gh secret set UPLOAD_KEYSTORE_BASE64`.
   While the app is still a draft in the Play Console, also set the repository variable `PLAY_RELEASE_STATUS` to `draft`. Delete it once the first release is published.
6. Copy the SHA-1 of Play's **app signing key** into the Firebase project. Without it, Google sign-in fails in builds installed from Play.

### Local Android release builds

The Android build uses React Native 0.78.1, Node 22, Yarn 1.22, Java 17, Android SDK 36 and NDK 27.1.12297006.

Keep the following local setup files out of Git and restrict access to your user account:

- `.env.development` and `.env.production` supply environment-specific settings.
- `android/app/google-services.json` includes Firebase configuration for `space.trakio.app`.
- `android/local.properties` locates the Android SDK.
- `android/upload.keystore` and `android/signing.properties` provide release signing. The example file documents the required keys without including credentials.

Keystore paths in `android/signing.properties` are relative to `android/`, so this setup uses `MYAPP_UPLOAD_STORE_FILE=upload.keystore`. Gradle project properties, including CI environment variables, override the local signing file. Missing release credentials cause the build to fail with a setup error.

From this checkout's root:

```sh
yarn install --frozen-lockfile
yarn test --ci --runInBand
yarn build:ar     # signed release APK
yarn build:play   # signed release AAB
```

The APK is written under `android/app/build/outputs/apk/release/`; the AAB is `android/app/build/outputs/bundle/release/app-release.aab`. Builds do not install or publish the app. Choose a new version code before uploading another release to Play.

Copy `android/signing.properties.example` to `android/signing.properties` and fill in the upload key credentials locally before building.


## Working on it

- **Branches:** every feature or fix starts from an up-to-date `main` on its own branch (`feat/...`, `fix/...`, `docs/...`) and goes back through a pull request.
- **Commits:** `type(scope): summary` (feat, fix, refactor, docs, style, chore, build...), at most four files per commit, one change per commit.
- **Before a PR:** `npx tsc --noEmit` should show no errors in `src/` (about 60 errors from third-party packages are known and ignored), and `yarn lint` should have no errors.
- **Testing:** use the Android emulator against your local API and the demo seed. Seeded friends have never signed in, so chatting with them logs a "Key not found" 404 in debug builds; that's expected.

## What's next

Done so far: direct splitting with accepted friends and provisional splitting with invited people, who review their prior expenses after signing up, groups with simplify debts, payments with undo, reminders, the activity feed, My money with your share of splits, and the chat history with each friend.

Still open, roughly in order:

1. **No surprise debts.** When someone adds an expense saying you owe them, it should wait for your OK before it counts, with block and report for abuse. The schema already has the status fields for it.
2. **Settle with UPI.** Tapping Settle opens a UPI app with the payee and amount filled in, and comes back to mark it paid.
3. **Better invites.** Pick people from contacts and invite by SMS or WhatsApp, not only email.
4. **Chat for people without keys.** Show "messages start once they open Trakio" instead of failing to send.
5. **Recurring expenses** for rent and subscriptions.
6. **Insights:** trends over months, smarter categories, receipt scanning.
7. **Premium:** decide what sits behind `isPremium` and build the paywall.
8. **Housekeeping:** error reporting and request logs, dropping the unused database columns listed in the backend's `docs/api.md`, and testing on iOS again.

Open questions: is India (UPI) the only market for now, and what's the one number that says the app is working (the old proposal was "settled balances per week")?
