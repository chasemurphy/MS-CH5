# MS-CH5 Join List

All joins are verified against `app/index.html` and `app/services/*.js`. Analog values use the CH5 0–65535 scale unless noted. Temperature joins are ×10 integer (e.g. `720` = 72.0 °F).

Direction:
- **→** Panel → SIMPL (the panel emits this)
- **←** SIMPL → Panel (the panel listens to this)
- **↔** Bidirectional (slider-style)

---

## Global / Header

| Type | # | Dir | Purpose |
|------|----|-----|---------|
| s | 1 | ← | Header title text (default binding on `<ch5-text id="header-title">`) — individual pages override this on room changes |
| n | 1 | ← | Theme selector: `0` = light, `1` = dark, `2` = custom |

Each page service overrides the header when its room-name serial updates:
- Lighting → reads `s600`, writes `"{room} Lighting"`
- Shades → reads `s851`, writes `"{room} Shades"`
- Climate → reads `s961`, writes `"{room} Climate"`
- Music → writes the anchor zone's name (from its drawer row, falling back to `s395`) plus `+N` for other grouped zones

---

## Navigation

| Type | # | Dir | Purpose |
|------|---|-----|---------|
| b | 1 | ↔ | Lighting tile press / feedback / show-page trigger |
| b | 2 | ↔ | Climate tile press / feedback / show-page trigger |
| b | 3 | ↔ | Shades tile press / feedback / show-page trigger |
| b | 4 | ↔ | AV tile press / feedback |
| b | 5 | ↔ | Music tile press / feedback / show-page trigger |
| b | 6 | ↔ | Security tile press / feedback |
| b | 7 | ↔ | System tile press / feedback |
| b | 8 | ↔ | Access tile press / feedback |
| b | 11–18 | ← | Home tile show/hide (one per tile above, offset +10) |
| b | 200 | ↔ | Home nav button press / nav-to-home trigger |

Page-change rule: when SIMPL latches `d1/d2/d3/d5/d200` high, the panel switches to that page.

---

## Home Page

No additional joins beyond the nav block above.

---

## Lighting Page

### Loads (20 loads)
Per load N (1–20), base digital = 700 + N, base analog = 700 + N, base serial = 600 + N.

| Type | Range | Dir | Purpose |
|------|-------|-----|---------|
| b | 701–720 | ↔ | Load on/off toggle press + selected fb |
| n | 701–720 | ↔ | Load level (0–65535) |
| b | 721–740 | → | Raise (hold — true while pressed) |
| b | 741–760 | → | Lower (hold — true while pressed) |
| b | 821–840 | → | Slider touch pulse (panel emits while user drags) |
| s | 601–620 | ← | Load name |

### Room Drawer (32 rooms)

| Type | Range | Dir | Purpose |
|------|-------|-----|---------|
| b | 651–682 | ↔ | Room select (panel pulses; SIMPL echoes selected fb) |
| b | 1541–1572 | ← | Room visible (show/hide drawer item) |
| b | 781–812 | ← | "Lights on" indicator on drawer row |
| s | 641–672 | ← | Room name |

### Scenes (12)

| Type | Range | Dir | Purpose |
|------|-------|-----|---------|
| b | 761–772 | ↔ | Scene press + selected fb |
| s | 621–632 | ← | Scene name |

### Header

| Type | # | Dir | Purpose |
|------|----|-----|---------|
| s | 600 | ← | Current-room name (panel appends " Lighting") |

---

## Shades Page

### Shade Cards (10 shades)

| Type | Range | Dir | Purpose |
|------|-------|-----|---------|
| s | 841–850 | ← | Shade name |
| b | 841–850 | ← | Moving indicator (animates card when true) |
| n | 841–850 | ← | Position 0–65535 (0 = closed) |
| b | 851–860 | → | Open (pulse) |
| b | 861–870 | → | Close (pulse) |
| b | 881–890 | → | Raise (hold) |
| b | 891–900 | → | Lower (hold) |

### Room Drawer (31 rooms)

| Type | Range | Dir | Purpose |
|------|-------|-----|---------|
| b | 1101–1131 | ↔ | Room select + selected fb |
| b | 1581–1611 | ← | Room visible |
| b | 1132–1162 | ← | "Shades active" indicator |
| s | 1101–1131 | ← | Room name |

### Scenes (12)

| Type | Range | Dir | Purpose |
|------|-------|-----|---------|
| b | 1163–1174 | ↔ | Scene press + selected fb |
| s | 852–863 | ← | Scene name |

### Header

| Type | # | Dir | Purpose |
|------|----|-----|---------|
| s | 851 | ← | Current-room name (panel appends " Shades") |

---

## Climate Page

### Thermostat Analogs (×10 °F — e.g. `725` = 72.5 °F)

| Type | # | Dir | Purpose |
|------|----|-----|---------|
| n | 961 | ← | Current temperature |
| n | 962 | ← | Heat setpoint (Heat mode + Dual-Auto) |
| n | 963 | ← | Cool setpoint (Cool mode + Dual-Auto) |
| n | 964 | ← | Setpoint minimum — scales the arc ring |
| n | 965 | ← | Setpoint maximum — scales the arc ring |
| n | 966 | ← | Single-Auto setpoint value (used when "show single" is active) |

### Mode / Fan / Schedule (press + feedback on the same join)

Each button pulses the join on press, then latches to "active" state when SIMPL drives the same join high. Wire these with a Toggle symbol or SIMPL+ logic bus that echoes the press back as feedback.

| Type | # | Dir | Purpose |
|------|----|-----|---------|
| b | 961 | ↔ | Mode: Heat |
| b | 962 | ↔ | Mode: Cool |
| b | 963 | ↔ | Mode: Auto |
| b | 964 | ↔ | Mode: Off |
| b | 965 | ↔ | Fan: Auto |
| b | 966 | ↔ | Fan: On |
| b | 967 | ↔ | Schedule: Run |
| b | 968 | ↔ | Schedule: Hold |
| b | 969 | ↔ | Schedule: Away |

### Setpoint ± (pulse, panel → SIMPL)

| Type | # | Dir | Purpose |
|------|----|-----|---------|
| b | 971 | → | Heat + |
| b | 972 | → | Heat − |
| b | 973 | → | Cool + |
| b | 974 | → | Cool − |
| b | 977 | → | Single-Auto + |
| b | 978 | → | Single-Auto − |

### Visibility (SIMPL → panel)

| Type | # | Dir | Purpose |
|------|----|-----|---------|
| b | 970 | ← | Show/hide the **Auto** mode button (drive high when Auto is supported) |
| b | 975 | ← | Show the **single** setpoint row (drive high for Single-Auto mode or Heat/Cool-only modes where only one SP is relevant — panel uses `n966`) |
| b | 976 | ← | Show the **dual** setpoint rows (Heat + Cool; drive high for Dual-Auto mode — panel uses `n962` and `n963`) |

If neither `d975` nor `d976` is high, the setpoint card is hidden (e.g. Off mode).

### Room Drawer (30 rooms)

| Type | Range | Dir | Purpose |
|------|-------|-----|---------|
| b | 901–930 | ↔ | Room/thermostat select + selected fb |
| b | 1641–1670 | ← | Room visible |
| b | 931–960 | ← | "Climate active" indicator |
| s | 901–930 | ← | Room name |

### Header / Dial Labels

| Type | # | Dir | Purpose |
|------|----|-----|---------|
| s | 961 | ← | Current-room name (panel appends " Climate") |
| s | 962 | ← | Thermostat name shown in dial center |

### Freed in this revision

`d979`–`d983` are no longer used — they were the separate mode/fan/sched press joins before press+fb were unified onto `d961`–`d969`.

---

## Music Page

32 zones, 80 sources, one shared set of controls. Zones are **grouped**: the panel checks zones into a group, and the SIMPL+ module `simpl/MS Music Group v1.0.usp` routes every source press and Power Off to all of them. The crosspoint follows one **anchor** zone (the one checked first) for Now Playing, source feedback and volume. Every time the panel enters the Music page it pulses `d373`, which clears the group, so the first zone picked becomes the anchor. Design and step-by-step wiring: `Progress/music-grouping-plan.md`.

### Zones (32) — Zone N = 1…32

| Type | # | Dir | Purpose |
|------|----|-----|---------|
| b | 341–372 | ↔ | Group toggle (pulse) + in-group fb (checkmark) → module `Zone_Toggle[N]` / `Zone_In_Group[N]` |
| b | 373 | → | Music page entered (pulse, on every real page change into Music) → module `Clear_Group` |
| b | 501–532 | ← | Anchor fb (brass bar) ← module `Zone_Is_Anchor[N]`. The panel no longer pulses these. All low while the group is empty |
| s | 401–432 | ← | Zone name (empty = row hidden) |
| s | 341–372 | ← | Zone's current source name (drawer subtext; empty = "— off —") |
| b | 581–612 | ← | Zone-on fb (drawer dot) |
| n | 401–432 | ← | Zone volume (drawer readout) |

### Sources (80)

| Type | # | Dir | Purpose |
|------|----|-----|---------|
| b | 401–480 | ↔ | Press → module `Source_Press[N]` (whole group). Fb = anchor's current source, from the crosspoint |
| s | 451–530 | ← | Source name |
| b | 1701–1780 | ← | Source visible (high = show button) |

### Anchor controls (through the crosspoint)

| Type | # | Dir | Purpose |
|------|----|-----|---------|
| s | 395 | ← | Anchor zone name (header falls back to this) |
| s | 396 | ← | Anchor source name |
| n | 400 | ← | Anchor volume |
| b | 391 / 392 | → | Volume up / down (hold) |
| b | 393 | ↔ | Mute (pulse + fb) |
| b | 400 | ↔ | Power Off: press → module `Power_Off` (whole group); fb from the crosspoint |
| b | 381 / 382 / 383 | ↔ | Play / Pause / Next (Play and Pause have fb) |
| b | 395 | ← | Now Playing card visible |
| s | 380 | ← | Artwork URL |
| s | 381 / 382 / 383 / 384 | ← | Station / Artist / Album / Title |
| b | 301 | → | Media player panel open (level) |
| b | 307 | → | Media player can't register (pulse): has its tag but no Crpc.Register reply ever came back, 6s after the tag, repeats every 30s. No SIMPL action yet (the Object Router has no refresh input; re-selecting the source doesn't help). Do NOT loop to d306: a refresh tears down the player's session |
| b | 308 | ← | TEMP: media player debug readout visible while high (`zz-mpdebug.js`, not committed) |

### Global Volume rail (all zones that are on)

| Type | # | Dir | Purpose |
|------|----|-----|---------|
| n | 451–482 | → | Per-zone level set |
| b | 541–572 | ↔ | Per-zone mute (toggle + fb) |
| b | 619 | → | All zones off |

### SIMPL+ module — `MS Music Group v1.0` (one per panel IPID)

| Module signal | Wire to |
|---|---|
| `Zone_Toggle[1–32]` / `Zone_In_Group[1–32]` | Panel d341–d372 press / fb |
| `Source_Press[1–80]` | Panel d401–d480 press (take these **off** the crosspoint; keep the fb on it) |
| `Power_Off` | Panel d400 press (off the crosspoint; fb stays) |
| `Clear_Group` | Panel d373 press (every Music page entry). Unchecks all zones; they keep playing |
| `Zone_Is_Anchor[1–32]` | Wherever the old d501–d532 presses went (crosspoint select / interlock), plus d501–d532 fb. All low while the group is empty (the interlock stays on the last room; the panel greys out its controls until a pick) |
| `Zone_Source[1–32]` | Zone N's matrix route analog (1–80 = source, 0 = off) |
| `Zone_Route_Pulse[1–32]` | Zone N's "on" logic. Fires on every route, even to the same source |
| `Zone_Off_Pulse[1–32]` | Zone N's off logic |
| `Anchor_Zone`, `Group_Count` | Optional (debugger / other logic) |

---

## Notes for the SIMPL Programmer

- **Pulse** presses are single-clock high then low. Any "selected fb" on the same join is SIMPL's latch after processing the command.
- **Hold** presses stay high while the user is pressing and go low on release (pointer-up / pointer-leave). Wire these to your ramp / analog-step logic.
- **Slider analogs** are bidirectional. Panel sends user drags; SIMPL should send back the current hardware state so the slider tracks external changes. Panel also pulses the `+7` slider-touch join while the user is dragging — use this to gate feedback so the slider doesn't fight the user.
- **Room drawers** are crosspoint switches (except Music, which groups zones through the `MS Music Group` module; see above). The panel pulses a select join; SIMPL routes that room's state onto the page's shared joins (e.g. load levels, shade positions, thermostat values). This is why the number of "load cards" / "shade cards" / "mode buttons" on the panel is fixed — SIMPL decides what each one controls.
- **Show/visible** joins hide drawer rows SIMPL doesn't want exposed in the current project. If every row should be visible, just tie them high.
