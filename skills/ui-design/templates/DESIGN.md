---
# The tokens below are generated from the token source (theme.css, or the DTCG files); never edit by hand.
version: alpha
name: <Product>
description: <One line on who uses the product, on what device, and how it should feel.>
colors:
  neutral: "#fafafa"
  surface: "#ffffff"
  on-surface: "#18181b"
  on-surface-muted: "#52525b"
  on-surface-subtle: "#71717a"
  line: "#e4e4e7"
  line-strong: "#d4d4d8"
  primary: "#18181b"
  on-primary: "#ffffff"
typography:
  display:
    fontFamily: system-ui
    fontSize: 30px
    fontWeight: 600
    lineHeight: 36px
  title:
    fontFamily: system-ui
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
  heading:
    fontFamily: system-ui
    fontSize: 18px
    fontWeight: 600
    lineHeight: 28px
  body:
    fontFamily: system-ui
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  small:
    fontFamily: system-ui
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  caption:
    fontFamily: system-ui
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
rounded:
  control: 12px
  card: 16px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.small}"
    rounded: "{rounded.full}"
    height: 40px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.card}"
    padding: 20px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    height: 40px
  input-outline:
    backgroundColor: "{colors.line-strong}"
    height: 1px
  input-placeholder:
    textColor: "{colors.on-surface-subtle}"
  divider:
    backgroundColor: "{colors.line}"
    height: 1px
  hint:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.small}"
---

# DESIGN.md: <Product>

Written in the [DESIGN.md format](https://github.com/google-labs-code/design.md) (version alpha).
The prose below is written by hand and says how to use the tokens; the front matter is generated
from the token source and is never typed. Every UI change follows this file and is not done until
it passes [Definition of done](#definition-of-done). Where a token's name here differs from its
class name in code, say so once here (in the template: `neutral` is `ground`, `on-surface` is
`ink`, `primary` is `ink`, `on-primary` is `on-ink`). After any edit, the linter is clean (0 errors,
0 warnings): `npx -y -p @google/design.md@0.4.0 designmd lint docs/design/DESIGN.md`.

## Overview

Who uses each kind of screen, on what device, and what it should feel like. Then the principles,
in order of weight, each one line (for example: one job per screen; state before detail; actions
in one place; same thing, same look).

## Colors

What each colour is for, its contrast on the page colour, and where it must not be used (a colour
too light for small text, red only for loss and errors). The fixed strength for each colour job:
tints, borders, focus rings.

## Typography

Each type size by its job (page title, section heading, body, label, caption), the font for each,
and where figures are tabular. Inputs are 16px on phones.

## Layout

The spacing steps, the page widths, and one template per kind of screen. A new screen starts from
its template; a new kind of screen is added here first.

### Customer screen

```
Eyebrow
Page title
One line of plain prose, at most.

┌───────────────────────────────┐
│ The one focal point: the      │
│ answer, the next step         │
└───────────────────────────────┘
[ Input                       ]
[         Primary action      ]
```

- One task at a time, mostly on a phone; controls at least 44px tall.
- Errors beside the field; a hint only where it teaches something.

### Admin list

```
Records                                        [ + Add a record ]
[ Search…              ] [ Filter ▾ ]           3 of 12 records
┌───────────────────────────────────────────────────────────────┐
│ Name              Field      Field       ✓     ● Status       │
│ Name              Field      Field       ✗     ● Status       │
└───────────────────────────────────────────────────────────────┘
```

- Compact rows on a computer, stacked cards on a phone; badges in a fixed column.
- One Add pattern: the primary button top right, and in the empty state.

### Admin editor

```
‹ Records
Record title                               ● Status
One meta line

┌ Details ────────────────────┐   ┌ Publishing ───────────┐
│ Label                       │   │ Status  [ Live ▾ ]     │
│ [ Field                   ] │   │ What the status means  │
└─────────────────────────────┘   ├───────────────────────┤
                                  │ ( Delete this record ) │
                                  └───────────────────────┘
╭───────────────────────────────────────────────────────────────╮
│ No changes to save                          [ Save changes ]  │  ← sticky, ends the page
╰───────────────────────────────────────────────────────────────╯
```

- Header: back link, title, the record's badges, one meta line.
- Delete at the foot of the side column, never beside Save.

## Elevation & Depth

How depth is made: surfaces and hairlines first, then the two shadows (cards on the page; menus,
popovers and sticky bars). At most two levels of nesting.

## Shapes

Each radius and what takes it: pills for buttons and badges, `control` for inputs, `card` for
cards and list containers.

## Components

One component per concept, in `components/ui`, each with its variants and when to use which. A
new look is written here before it is built.

## Do's and Don'ts

Short pairs, each a rule the code can be checked against (for example: do use `primary` for the
single most important action in a region; don't add a size, radius, shadow or colour that is not
in the front matter).

## Content & Copy

Sentence case, verbs on buttons, how dates and counts are written, what help text says (the
consequence, not the mechanics), and any words or punctuation the product avoids.

## Accessibility

Contrast, visible focus, target sizes (at least 44px; the browser checks assert it on customer
screens), names for icon-only buttons, heading order, and motion (colour, opacity and transform
only, never `transition-all`, reduced motion respected).

## Definition of done

A screen is done when:

1. It is built from tokens and `components/ui`.
2. The design audit budget is not exceeded.
3. The browser checks pass at all six widths, in every state.
4. `web-interface-guidelines` is clean on the changed files.
5. The design-reviewer's High and Blocker findings are resolved.
6. The person walks the flow once in a real browser, and on a phone for the keyboard and safe
   areas.

## Decisions

Each ruling on this file, with who made it and when. A reversed ruling stays, marked reversed.

| # | Decision | Ruled by, date |
|---|---|---|
