# Chai Shots — mobile inbox for agents

A lite iPhone / Android app for your support team, modelled on Intercom's mobile inbox.
It talks to your existing Chai Shots server (the `help-desk` repo) — no server changes needed.

Built with Expo (SDK 58) + React Native + TypeScript, one codebase for iOS and Android.

## What it does

| Screen | What you can do |
| --- | --- |
| **Sign in** | Email and password, then a 6-digit code (or a backup code) for accounts with two-factor sign-in. The server address is built in (see below) or, in a build without one, typed here. You stay signed in (the token is kept in the phone's secure storage). |
| **Inbox** | Pick an inbox (Your inbox, Mentions, Created by you, All, Unassigned, each team) with counts · Open / Snoozed / Closed · Newest / Oldest · pull to refresh · live updates. Swipe a row left: Open → Snooze / Close, Snoozed → Unsnooze / Close, Closed → Reopen. |
| **Conversation** | Customer bubbles (grey, "Sent from Chrome on macOS · 4h ago"), team bubbles (blue, "Seen"), internal notes (yellow), event lines, inline images. Reply bar: **Aa** switches Reply ↔ Note, **GIF**, **photo** (camera or library), Reply button. Messages appear instantly and new ones arrive live. |
| **Actions** | Close / Reopen, Snooze, Assign (you, a teammate, unassigned), Team, Share conversation, open the customer. |
| **Customer profile** | Avatar, location and local time, USER / LEAD badge, tags (add; long-press to remove), details, device section, every attribute and company ("View all"), their conversations, ⋯ to copy id / email / phone. |
| **Search** | People (name, email, phone) and conversations (message text). |
| **Contacts** | Everyone, searchable, newest first. |
| **Settings** | Away mode, chime / vibration alerts, server address, sign out. |
| **Push** | A notification when a customer writes while the app is closed; tap to open the chat (see below). |

Left out on purpose (use the desktop dashboard): knowledge base, chat flows, AI settings,
analytics, macros, issues, imports, workspace settings.

**Change the header colour** in one place: `HEADER_BLUE` in [`src/theme.ts`](src/theme.ts).

## Your server's address

Put your live address in [`app.json`](app.json) before building the app for your team:

```json
"extra": { "serverUrl": "https://help.yourcompany.com" }
```

Add your Messenger App ID too (Settings › Messenger Live Chat › Install) so Sign in shows your logo and
company name before anyone has signed in:

```json
"extra": { "serverUrl": "https://help.yourcompany.com", "appId": "YOUR_APP_ID" }
```

The logo and name come from the dashboard (Settings › Messenger › Appearance, and the workspace name), so
changing them there changes the app too. The app's home-screen icon and its name under the icon are
part of the build: replace the images in `assets/` and `name` in `app.json`, then build again.

With `serverUrl` set, the Server field is gone from Sign in and Settings and the app always uses that address.
Leave it empty (`""`) while developing: the sign-in screen then asks for the address.

## Run it on your Mac (iOS Simulator)

You need Node 20+ and Xcode (for the simulator).

```bash
npm install
```

```bash
npx expo start
```

Press **i** to open it in the iOS Simulator (it installs the free *Expo Go* app the first time).
Your Chai Shots server must be running; in the simulator, `http://localhost:3000` works.

## Run it on your own phone (Expo Go)

1. Install **Expo Go** from the App Store / Play Store.
2. Run `npx expo start` on your computer and scan the QR code with the phone's camera (iPhone) or Expo Go (Android). Phone and computer must be on the same Wi-Fi.
3. On the sign-in screen, **don't use `localhost`** — on a phone that means the phone itself. Use either:
   - your live address, e.g. `https://help.yourcompany.com` (easiest), or
   - your computer's network address, e.g. `http://192.168.1.100:3000` (find it in System Settings › Wi-Fi › Details › IP address). The server must accept connections from the network, not only from localhost.

## Showing app version and device model in the profile

The Messenger already sends, with every customer message, the platform (iOS / Android / web),
whether it came from an app or a browser, and the browser / OS. That's what the
"Sent from Android App" line and the profile's device section show.

The profile also shows these extra fields when a person has them as **custom attributes**:

| Attribute key | Shown as |
| --- | --- |
| `app_version` | App version |
| `device_model` | Device |
| `os_version` | OS version |
| `app_sessions` | Sessions |

To fill them in:
1. In the desktop dashboard, add them under **Settings › People data** (type *text*, or *number* for sessions).
2. Have your own backend set them for each user — for example right after the user logs in to your app:
   `PUT /api/customers/<user id>` with `{ "attributes": { "app_version": "2.4.1", "device_model": "iPhone 15", "os_version": "iOS 18.2" } }`, using a teammate's token.

The Messenger itself can't send these yet; letting it do so is a small server change
(accept `attributes` from the Messenger), which we can add when you want.

## Push notifications

When a customer writes, the teammate's phone gets a notification ("Krish: Is my refund done?");
tapping it opens that conversation. Who gets it: the assigned teammate; for unassigned chats,
the members of the chat's team inbox, or everyone if there's no team. Nobody in Away mode.
Signing out of the app stops pushes to that phone.

This needs two things:

1. **The server change** on the `mobile-push-notifications` branch of the `help-desk` repo
   (adds `POST/DELETE /api/auth/push-token` and sends through Expo's free push service).
   Merge and deploy it like any other change. Optional: set `EXPO_ACCESS_TOKEN` on the server
   if you turn on "enhanced push security" in your Expo account.
2. **Your own build of the app** — push doesn't work in Expo Go (Android removed it; iOS is limited),
   and never in the simulator. Link the app to an Expo project once, then make a build (next section):

```bash
npx eas-cli@latest init
```

That adds the project id to `app.json`, which the app needs to get a push token. iOS also needs
the push key, which EAS creates for you during the first iOS build (answer "yes" when it asks).

## App Store / Play Store builds (EAS)

Expo's build service (EAS) builds and signs the apps in the cloud — no Xcode archive needed.
You need an **Apple Developer** account ($99/year) for iOS and a **Google Play Console**
account ($25 once) for Android, plus a free Expo account.

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest build:configure
```

```bash
npx eas-cli@latest build --platform ios
```

```bash
npx eas-cli@latest build --platform android
```

```bash
npx eas-cli@latest submit --platform ios
```

Before the first store build, check in [`app.json`](app.json): the app name, `ios.bundleIdentifier`
and `android.package` (currently `com.chaishots.agent`), and the icons in `assets/`.
For production, use an `https://` server address; `NSAllowsArbitraryLoads` in `app.json`
only exists so local `http://` testing works and can be removed once you're on https.

## Project layout

```
src/app/            screens (expo-router: every file is a screen)
  sign-in.tsx
  (tabs)/           Contacts · Inbox · Settings + the floating pill bar
  conversation/[id].tsx, actions/[id].tsx, profile/[id].tsx, attributes/[id].tsx, search.tsx
src/components/     header, sheets, rows, bubbles, snooze picker, GIF picker
src/lib/            API client, sign-in, live updates (Socket.IO), store, formatting
src/theme.ts        colours (HEADER_BLUE)
```

Checks: `npx tsc --noEmit` (types) and `npx expo-doctor` (dependencies).
