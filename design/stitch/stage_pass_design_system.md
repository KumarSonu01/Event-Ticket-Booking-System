---
name: "Stage Pass Design System"
description: "Energetic, high-clarity live event ticketing design system inspired by BookMyShow with crimson-rose actions, slate navigation chrome, and crisp neutral event cards."
---

## Overview

Stage Pass is a city-first live entertainment and event ticketing platform ("Your next night out, one tap away."). Inspired by BookMyShow's scannable discovery layout, the design system pairs a deep slate-charcoal navigation and footer chrome with a clean, neutral light-gray page canvas and crisp white event cards. Vibrant crimson-rose primary actions guide users from event discovery to seat selection and digital ticket checkout in under a minute.

The visual style is **Modern & Editorial**: clean card grids, bold poster imagery, tabular pricing and seat counts, and clear semantic status badges (Available, Seated, Standing, Sold Out, Started) so audiences can scan availability at a glance.

## Colors

The palette uses a rich crimson-rose primary (`#B10046` / `#D91B5C`) for primary booking CTAs and active states, anchored by deep slate-charcoal navigation chrome (`#1F2533` and `#2B3148`) and neutral white/cool-gray surfaces (`#FFFFFF` / `#F5F5F7`) so event posters and seat maps remain the focal point.

- **Primary & Primary Container:** High-energy crimson-rose for "Book Tickets", active tabs, and selected seats.
- **Tertiary:** Deep emerald green for available seats, confirmed bookings, and active pass indicators.
- **Error & Warning:** Distinct red for "Sold Out" and cancellation actions; warm amber for "Filling Fast" and "Started" event states.
- **Header & Footer Chrome:** Deep slate-charcoal top bar, category strip, and persistent footer matching BookMyShow's familiar hierarchy.

```yaml
colors:
  header-bg: "#1F2533"
  on-header: "#FFFFFF"
  subnav-bg: "#2B3148"
  on-subnav: "#E2E8F0"
  footer-bg: "#2B3148"
  on-footer: "#CBD5E1"
  neutral-canvas: "#F5F5F7"
  card-white: "#FFFFFF"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  light:
    primary: "#B10046"
    on-primary: "#FFFFFF"
    primary-container: "#D91B5C"
    on-primary-container: "#FFF3F3"
    secondary: "#A33852"
    on-secondary: "#FFFFFF"
    secondary-container: "#FD7D97"
    on-secondary-container: "#751230"
    tertiary: "#006634"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#008244"
    on-tertiary-container: "#DCFFE0"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FFF8F7"
    on-background: "#27171A"
    surface: "#FFF8F7"
    surface-dim: "#F0D3D6"
    surface-bright: "#FFF8F7"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FFF0F1"
    surface-container: "#FFE9EA"
    surface-container-high: "#FFE1E4"
    surface-container-highest: "#F9DBDE"
    on-surface: "#27171A"
    surface-variant: "#FFD9DE"
    on-surface-variant: "#5B4044"
    outline: "#8F6F73"
    outline-variant: "#E3BDC2"
    inverse-surface: "#3E2C2E"
    inverse-on-surface: "#FFECEE"
    inverse-primary: "#FFB2BE"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#FFB2BE"
    on-primary: "#660026"
    primary-container: "#D91B5C"
    on-primary-container: "#FFF3F3"
    secondary: "#FFB2BE"
    on-secondary: "#650326"
    secondary-container: "#841F3B"
    on-secondary-container: "#FF97A9"
    tertiary: "#73DC93"
    on-tertiary: "#00391A"
    tertiary-container: "#008244"
    on-tertiary-container: "#DCFFE0"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#1E0F12"
    on-background: "#F9DBDE"
    surface: "#1E0F12"
    surface-dim: "#1E0F12"
    surface-bright: "#473437"
    surface-container-lowest: "#180A0D"
    surface-container-low: "#27171A"
    surface-container: "#2C1B1E"
    surface-container-high: "#372528"
    surface-container-highest: "#423033"
    on-surface: "#F9DBDE"
    surface-variant: "#5B4044"
    on-surface-variant: "#E3BDC2"
    outline: "#AA888D"
    outline-variant: "#5B4044"
    inverse-surface: "#F9DBDE"
    inverse-on-surface: "#3E2C2E"
    inverse-primary: "#BC004C"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

Stage Pass uses **Alata** for geometric, high-impact display and section headlines, **Instrument Sans** for clean, legible event metadata, body copy, and form labels, and **Source Code Pro** for event codes (`SP-100`, `MB-201`, `TC-310`, `FC-044`), ticket IDs, and seat coordinates.

```yaml
typography:
  display-lg:
    fontFamily: "Alata"
    fontSize: 40px
    fontWeight: 400
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Alata"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Alata"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Alata"
    fontSize: 22px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Alata"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.3px
```

## Layout & Spacing

Desktop web views use a **Fixed-Max-Width Container** (`max-w-7xl`, 1280px) centered on a neutral canvas (`bg-neutral-canvas`), with full-bleed header, category sub-navigation, and footer bands. An 8px base spacing scale (with 4px micro-steps) keeps card grids, filter bars, and booking summaries aligned.

- **Desktop:** 12-column grid, 4-column event card grids (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`), 24px gutters, 32px–48px vertical section rhythm.
- **Booking & Dashboard:** 8/4 asymmetric split (main seat map or ticket list on left, sticky order summary or pass preview on right).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Cards sit on a crisp white surface (`bg-card-white`) over `bg-neutral-canvas` with subtle 1px hairline borders (`border-light-outline-variant`) and light ambient shadows on hover. Modals and sticky booking summaries use soft elevation without heavy drop shadows or glassmorphism.

## Shapes

Modern, approachable corner radii: 8px (`DEFAULT`) for buttons, inputs, and seat tiles; 12px (`md`) for event cards and panels; 16px (`lg`) for hero banners and modals; pill (`full`) for category filter chips and status badges.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are snappy and immediate. Button hovers, seat selection toggles, and filter chip switches settle in 120ms; modal and drawer transitions ease out in 220ms. Only `transform`, `opacity`, and color properties animate.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Warm, energetic, and direct — like a local city guide helping you pick tonight's show.
- **Capitalisation:** Title Case for event names, venues, and navigation items; Sentence case for descriptions, policies, and helper text.
- **Terminology:** Use "Events", "Shows", "Seats", "Standing", "Tickets", "Bookings", "Event Code". Always format prices in Indian Rupees (`₹450`, `₹1,200`) with `tabular-nums`.
- **Action Labels:** Specific verb phrases ("Book Tickets", "Select Seats", "View Digital Pass", "Cancel Booking", "Save Profile").
- **Do's and Don'ts:**
  - Do show event codes (`SP-100`, `MB-201`, `TC-310`, `FC-044`), venue, date/time, and seat/standing status clearly on every event card.
  - Do include the persistent Stage Pass footer with company, email, support, phone, address, links, social, and copyright on every page.
  - Don't use generic placeholder names, external image URLs, or real payment card processing copy (payment is simulated).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
