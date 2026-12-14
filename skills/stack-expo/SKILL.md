---
name: stack-expo
description: "Notes for Expo and React Native: the dev server, development builds, SDK upgrades, the emulator, the keyboard. Use only in Expo projects."
---

# Expo stack

## Expo and React Native
- **Reaching the dev server:** one Wi-Fi name can be several networks; compare the laptop's and
  phone's IP addresses first. Fix with the laptop's hotspot and `REACT_NATIVE_PACKAGER_HOSTNAME`,
  or USB with `adb reverse tcp:8081 tcp:8081`. `expo start --localhost` listens on `[::1]` only
  and `adb reverse` uses IPv4: set `REACT_NATIVE_PACKAGER_HOSTNAME=127.0.0.1` instead. `CI=1`
  stops Metro watching files; another Metro may hold 8081.
- **Native packages:** every device needs a new development build once one is added; record which
  devices have which build. An Expo module throws as it is imported when the build lacks its
  native half, taking down every older build at start: import new native modules where they are
  used (`await import(…)`).
- **SDK upgrades with npm:** delete `node_modules` and the lockfile, `npm install`, then
  `npx expo install --fix`, and pin.
- **Emulator:** a snapshot boot can come up broken (`adb emu kill`, restart with
  `-no-snapshot-load`). With the laptop's keyboard attached there is no on-screen keyboard, which
  hides keyboard bugs: `adb shell settings put secure show_ime_with_hard_keyboard 1` before
  testing any text field. Google Play images have no `adb root`; set the time zone in Settings.
  Two launch links in a row crash the dev client: force-stop it, send one.
- **Keyboard:** edge to edge, Android no longer resizes the window. `KeyboardAvoidingView` with
  `behavior="padding"` on both platforms, and below a native header `keyboardVerticalOffset` =
  the view's top on screen (`measureInWindow`). A `Modal` is its own window and needs its own.
- Local Android builds on Windows fail on path length in the C++ step (`subst` does not help):
  build on EAS, or clone to a short path.
- React Compiler lint rejects `useRef(new Animated.Value(0)).current`: use
  `useState(() => new Animated.Value(0))`, and gestures from `onTouchStart` / `onTouchEnd` rather
  than a `PanResponder` made in render.
- `<Link asChild>` around a `Pressable` with a style function drew unstyled (SDK 58): a
  `Pressable` calling `router.push` keeps its style.
- `borderRadius: size / 2` inline came out square on Android (RN 0.88); a StyleSheet
  `borderRadius: 9999` with `overflow: "hidden"` drew the circle.
- React Query pauses queries, not only mutations, while `onlineManager` says offline: every load
  made offline sat pending with no error. Queries: `networkMode: "always"` with
  `refetchOnReconnect: true`; mutations keep the default.

## Versions checked on 2026-11-24

From [the process research, section 8](../../docs/research/2026-11-24-process-research.md#8-toolchains-versions-as-of-2026-11-24).

| Tool | Version, date | Note |
|---|---|---|
| Maestro on EAS Workflows | | Expo end-to-end; EAS free plan: 15 Android and 15 iOS builds, 60 workflow minutes a month |
