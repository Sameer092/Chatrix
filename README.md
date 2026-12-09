# 💬 Chatrix

![Expo](https://img.shields.io/badge/Expo-SDK%2052-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.76.9-61DAFB?logo=react&logoColor=black)
![Redux](https://img.shields.io/badge/Redux-4.x-764ABC?logo=redux&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Realtime-3FCF8E?logo=supabase&logoColor=white)

> A social chat app built with React Native (Expo) and Supabase.
> Chatrix combines real-time messaging, a social feed, group chats and a friend system
> in one dark-themed mobile app.

---

## 📖 Overview

Chatrix targets iOS and Android. Supabase provides authentication, the Postgres database, real-time subscriptions and file storage. App state lives in a Redux store that is persisted to AsyncStorage, and every screen talks to Supabase through a per-domain API module.

---

## 📱 Screens

<p align="center">
  <img src="docs/screens/feed.png" width="24%" alt="Social feed" />
  <img src="docs/screens/comments.png" width="24%" alt="Comments with replies" />
  <img src="docs/screens/chat.png" width="24%" alt="Real-time chat" />
  <img src="docs/screens/groups.png" width="24%" alt="Groups" />
</p>
<p align="center">
  <img src="docs/screens/notifications.png" width="24%" alt="Notifications" />
  <img src="docs/screens/profile.png" width="24%" alt="Profile" />
  <img src="docs/screens/settings.png" width="24%" alt="Settings" />
  <img src="docs/screens/blocked-users.png" width="24%" alt="Blocked users" />
</p>

<p align="center"><sub>Feed · Comments · Chat · Groups · Notifications · Profile · Settings · Blocked users</sub></p>

These are previews drawn from the app's own layout and colours with demo data, not captures from a device.

---

## ✨ Features

- **Authentication** — email/password sign up and sign in, username availability check, animated splash and onboarding
- **Password reset** — the reset email links back into the app, which opens a Set New Password screen; an unfinished reset resumes after a restart
- **Social feed** — posts with multiple images, optimistic likes, comments with replies, pull to refresh, loads older posts as you scroll, share a post into a chat
- **Real-time messaging** — 1:1 chats over Supabase Realtime, typing indicators, read tracking with unread counts, online / last-seen status, edit and delete
- **Message types** — text, images, voice notes and file attachments
- **Group chat** — create groups, admin and member roles, add or remove members, group info and management
- **Friends** — send, accept and reject requests, unfriend
- **User search** — search by name or username through a Postgres function, with a 400 ms debounce
- **Profiles** — bio, avatar and cover photo
- **Notifications** — in-app feed with unread badges and mark-all-read; push delivery is wired but needs setup (see Push notifications)
- **Safety** — block and unblock users, report users and posts, blocked-users list
- **Account** — delete your account and all its data from Settings; in-app Help, Privacy Policy and Terms
- **Loading states** — every data screen shows a spinner on first load instead of an empty state

---

## 🧱 Tech Stack

| Category | Technology |
|---|---|
| Framework | React Native 0.76.9 + Expo SDK 52 |
| Language | JavaScript in `.tsx`/`.ts` files. `tsconfig.json` sets `noCheck`, so `npm run typecheck` only catches syntax errors |
| State | Redux + Redux Thunk + Redux Persist + Immutable.js |
| Navigation | React Navigation 6 (Native Stack + Bottom Tabs) |
| Forms | Formik + Yup |
| Styling | React Native `StyleSheet` + central `colors` + responsive `wp`/`hp` |
| Animations | React Native Reanimated 3 + Gesture Handler |
| Backend | Supabase (Auth, Postgres, Realtime, Storage, Edge Functions) |
| Media | Expo Image, Expo AV, Expo Image Picker, Expo Document Picker |
| Notifications | Expo Notifications |

---

## 🗂 Project Structure

```
Chatrix/
├── App.tsx                  # Provider + PersistGate + Main
├── index.ts                 # Entry
├── babel.config.js          # Module-resolver aliases
├── supabase/
│   ├── migrations/          # 001–009: schema, RLS, functions/triggers, fixes, access hardening, privacy/moderation
│   ├── functions/           # send-notification edge function
│   └── seed.sql             # Development seed data
└── src/
    ├── colors.ts            # Color palette
    ├── fonts.ts             # Font weights
    ├── config/              # constant.ts (env keys, page sizes, buckets), legal.ts (Help/Privacy/Terms text)
    ├── library/             # supabase client, secure session storage, storage uploads + signed URLs
    ├── utils/               # wp, hp, formatters, message helpers, error + moderation helpers
    ├── components/
    │   ├── common/          # Avatar, Button, Header, Loader, ListLoader, ErrorBoundary, TextField…
    │   └── …                # MessageBubble, MessageInput, VoiceRecorder, PostCard, CommentsSheet…
    ├── store/               # Redux: index, reducers + one folder per domain
    │   └── Auth · Chat · Friends · Groups · Notifications · Posts · Users · Common · Loader
    ├── stacks/              # Navigators: index (Main), AuthStack, AppStack, MainTabs
    └── routes/              # Screens (folder + index.tsx)
        └── Auth (Login, Register, ForgotPassword, ResetPassword…) · Feed · PostDetail · CreatePost · SharePost · ChatList · Chat · Groups ·
            GroupChat · GroupInfo · CreateGroup · Friends · Search · Notifications ·
            Profile · UserProfile · EditProfile · ImageViewer · Settings · BlockedUsers · Legal
```

### Path aliases
`@src` `@store` `@library` `@config` `@utils` `@components` `@routes` `@stacks` `@colors` `@fonts` `@assets` (configured in `babel.config.js` + `tsconfig.json`).

### Conventions
- **Redux per domain**: each `store/<Domain>/` has thunk `actions.ts` and an `api.js` for Supabase calls, plus an Immutable `reducers.ts` where the domain keeps state.
- **Screens and components** are folders containing `index.tsx`; styles live in a `StyleSheet.create` at the bottom of each file.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20+
- A [Supabase](https://supabase.com) account (free tier is fine)
- iOS Simulator / Android Emulator, or the Expo Go app on a device

### Installation & Run
```bash
cd Chatrix
yarn install
cp .env.example .env        # add your Supabase URL + anon key
npx expo start
```

Other scripts: `yarn lint` (ESLint), `yarn test` (Jest), `yarn typecheck` (syntax only). GitHub Actions runs all three on every push and pull request.

Press `i` for iOS, `a` for Android, or scan the QR code with Expo Go.

To test password reset in Expo Go, start with `npx expo start --localhost` (simulator) or `npx expo start --tunnel` (real device). Supabase refuses to redirect to a LAN IP address, which is what the default `exp://192.168.x.x` URL is.

---

## ⚙️ Environment Variables

Create a `.env` in the project root (Expo inlines `EXPO_PUBLIC_*` at build time):

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
EXPO_PUBLIC_PROJECT_ID=your-eas-project-id   # optional, for Expo push tokens
```
Find the Supabase values in **Supabase → Project Settings → API**. Never commit `.env` (already gitignored).

---

## 🗄 Supabase Setup

1. Create a project at [supabase.com](https://supabase.com).
2. **Authentication → Providers** → enable **Email**.
3. **Authentication → URL Configuration → Redirect URLs** → add `chatrix://**` (builds) and `exp://**` (Expo Go). Without these the password-reset email falls back to the Site URL.
4. Run the migrations in `supabase/migrations/` in order (`001` → `009`) in the SQL Editor. They create the tables, policies, functions and the five storage buckets (`avatars`, `covers`, `posts`, `messages`, `groups`). The project is not set up for the Supabase CLI (no `config.toml`), so nothing records which migrations have run; keep track yourself.
5. For push notifications, see the next section.

### Push notifications

The app asks for a push token after sign-in and asks the `send-notification` function to deliver each new notification. Three things must be in place, otherwise push is silently off:

1. Set `EXPO_PUBLIC_PROJECT_ID` in `.env` to your EAS project id.
2. Deploy the function: `supabase functions deploy send-notification`.
3. Use a real device with a development or production build. Simulators and Expo Go do not receive remote pushes.

---

## 🔐 Security Model

- **Row-level security** is enabled on every table. Users can read public profiles, posts, likes and comments, and only their own conversations, groups, friendships, requests and notifications.
- **Memberships** — conversations are created only through the `get_or_create_conversation()` function; group members can be added only by the group's admins or creator.
- **Friendships** are created only by a trigger when the receiver accepts a request.
- **Column-level update grants** limit what can change on a row a user owns: message text and deleted flag, read markers, request status, notification read state.
- **Push tokens** live in `push_tokens`, readable only by their owner.
- **Storage** — users write only under their own folder; group images only by that group's admins or creator. Image buckets accept image types only.
- **Chat attachments are private** — the `messages` bucket is not public; only the uploader and members of that chat can read a file, and the app loads them through one-hour signed URLs.
- **Blocking** is enforced in the database: no direct messages or friend requests between two users while either has blocked the other.
- **Session tokens** are kept in the device keychain/keystore (`expo-secure-store`), not plain AsyncStorage.
- **Password-reset links** are only accepted on the device that requested the reset, within one hour.
- **Account deletion** runs through `delete_own_account()`, which can only delete the caller's own account.
- **Secrets** — the app ships only the Supabase URL and anon key. `.env` is gitignored.

---

## ⚠️ Known Gaps

- **Outdated dependencies** — still on Expo SDK 52; `yarn audit` reports several hundred advisories, mostly in build tooling. Upgrading is a project of its own.
- **Legal text is a draft** — `src/config/legal.ts` describes what the app does today but has not been reviewed, and `SUPPORT_EMAIL` is empty.
- **Reports have no admin screen** — they land in the `reports` table and are reviewed from the Supabase dashboard.
- **Blocking does not hide group messages** from a blocked user who is in the same group.
- **Push notifications are untested** — the code path exists but has never run end to end (see Push notifications).
- **Type-checking is off** (`noCheck`), tests cover only the message helpers, and there is no crash reporting service.
- **`profiles.is_private`** is honoured by the policies, but no screen can set it.

---

## 📦 Deployment

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform all          # or ios / android
```

---

## 📄 License

MIT — for portfolio/demo use.
