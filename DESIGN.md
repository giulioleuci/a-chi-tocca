---
name: A chi tocca
description: Standard Android Material 3, seeded from the colour the teacher picks.
colors:
  seed-verde: "#1e5b46"
  seed-ardesia: "#2f4a63"
  seed-oltremare: "#1d4f91"
  seed-prugna: "#6a2f6b"
  seed-terracotta: "#9a3d1f"
  seed-grafite: "#33383d"
typography:
  large-title:
    fontSize: "28px"
    lineHeight: "36px"
    fontWeight: 500
  drawn-name:
    fontSize: "32px"
    lineHeight: "40px"
    fontWeight: 700
  title:
    fontSize: "22px"
    lineHeight: "28px"
  body:
    fontSize: "16px"
  label:
    fontSize: "14px"
    fontWeight: 500
  caption:
    fontSize: "12px"
rounded:
  control: "8px"
  card: "12px"
  hero: "28px"
spacing:
  inline: "4px"
  stack: "8px"
  item: "12px"
  inset: "16px"
  margin: "20px"
  group: "32px"
---

# Design System: A chi tocca

## Overview

The app looks like a well-made Android app and nothing else: Material 3 colour roles, type and shapes, so a teacher already knows where everything is. The one thing with a personality is the draw: the drawn student's name is large enough for the class to read and is uncovered from left to right, like being written.

School-themed looks (blackboard, exercise book, class register) were considered and rejected.

## Colors

On Android every colour comes from `getMaterialColors` for the chosen seed, light or dark (`expo/lib/scheme.android.ts`). `expo/lib/theme.ts` holds the seeds and the stand-in neutrals and accent roles for web and iOS; `expo/global.css` holds the first-paint copy of the neutrals.

Read colours with `useThemeColors` or the `bg-…` and `text-…` classes. Roles in use: `primary` (main action, numbers, section titles), `primaryContainer` (the drawn student, the selected chip), `card` (lists and grouped rows), `secondary` (pressed and track fills), `destructive`.

## Typography

System font only (Roboto on Android). Sizes follow the Material scale above and scale with the phone's font size. Numbers that change use tabular figures.

## Layout

One column with a 20 dp side margin and a readable maximum width on wide screens (`lib/layout.ts`). Tab root pages have a large title that collapses on scroll. On the draw screen the order is: rounds, progress, drawn student, actions, links, then everyone by state.

## Elevation & Depth

Flat. Depth is tonal (`card` over `background`); only menus and toasts cast a shadow.

## Shapes

Buttons are fully rounded. Chips and fields use `control`, cards `card`, floating surfaces `hero`. The numbered token is a ring.

## Components

- Buttons: `default` (filled, one per screen), `tinted` (secondary), `ghost` (text). At least 48 dp tall.
- Filter chips: list and round pickers; selected fills with `primaryContainer`.
- Drawn student card: `DrawPanel.tsx`; announced by TalkBack.
- Lists: `Row`, `Cell`, `SectionTitle` in `components/app/List.tsx`.
- Controls (switch, stepper, segmented, menu): native Compose through `components/native`.
- App icon: a question mark in a ring (like the numbered token) on the Verde seed; source `expo/assets/icon.svg`.

## Do's and Don'ts

- Do keep every touch target at 48 dp or more.
- Do let animations follow the phone's "remove animations" setting.
- Don't add custom fonts, textures or hand-picked hex colours in screens.
- Don't add a second signature effect; the name reveal is the only one.
