# Music Zone Grouping — Plan

**Status:** Approved 2026-10-13 (decisions A–C resolved below; A revised the same day)
**Rollback point:** git tag `pre-music-grouping` (commit `19b619d`), plus a saved copy of the current `.smw` (see Rollback below)
**Approach:** Option 2. The panel chooses which zones are in the group. A SIMPL+ module (`MS Music Group`) remembers the group and sends each source press to every zone in it.

---

## How it behaves

Using the example: Kitchen first, then Patio, Den, Office and Gym.

1. Tap the menu button. The zone list slides out. The panel's home zone (the module's `Default_Zone`) is already checked.
2. Say Kitchen is the home zone. It has a checkmark and the brass bar. Kitchen is the **anchor**: the crosspoint connects to it, so the page shows Kitchen's Now Playing, volume and source.
3. Tap Patio, Den, Office, Gym. Each one gets a checkmark. The brass bar stays on Kitchen, and the header reads **"Kitchen +4"**.
4. Tap **Done**. The list closes. Nothing is routed yet.
5. Tap **Source 1**. All five zones switch to Source 1 at once.
6. **Volume / Mute** change the anchor (Kitchen) only. The Global Volume rail is still there for the rest.
7. **Power Off** turns off all five. They stay checked, so tapping a source brings them all back.
8. Uncheck **Den**. Den keeps playing what it has, but it no longer follows the group.
9. Uncheck **Kitchen** (the anchor). The brass bar and the crosspoint move to the next-oldest zone, Patio. Kitchen keeps playing.
10. Try to uncheck the last checked zone. Nothing happens: there's always one zone checked, like every other page. To switch to a single different room, check the new one, then uncheck the old one.

On the TSW-1080 the zone list is a permanent sidebar. Checking works the same way, and there's no Done button.

---

## Joins

### New
| Purpose | Type | Join | Dir | Notes |
|---|---|---|---|---|
| Zone N group toggle + in-group fb | Digital | `d341`–`d372` | ↔ | Press = pulse to toggle. Fb = checkmark. Zone N = d(340+N), same numbers as the zone source names s341–s372 |

### Changed meaning
| Purpose | Type | Join | Before | After |
|---|---|---|---|---|
| Zone select | Digital | `d501`–`d532` | Panel pulses to select, fb = selected | **The panel stops pulsing these.** Fb only: high = anchor (brass bar) |
| Source select | Digital | `d401`–`d480` | Press went through the crosspoint to one zone | **Same press, new SIMPL path:** it goes to the module, which routes every zone in the group. Fb still comes from the crosspoint (anchor's source) |
| Power Off | Digital | `d400` | Through the crosspoint to one zone | Press goes to the module (grouped off). Fb unchanged |

### Unchanged
Vol up/down `d391`/`d392`, mute `d393`, `a400`, Now Playing `s380`–`s384`, d395, the Global Volume rail (`a451`–`a482`, `d541`–`d572`, `d619`), source names/visibility, zone names, zone-on feedback.

---

## SIMPL+ module: `MS Music Group v1.0.usp`

One instance per panel IPID, so each panel has its own group.

### Inputs / outputs

```
DIGITAL_INPUT   Zone_Toggle[32]       // panel d341–d372 press
DIGITAL_INPUT   Source_Press[80]      // panel d401–d480 press
DIGITAL_INPUT   Power_Off             // panel d400 press

DIGITAL_OUTPUT  Zone_In_Group[32]     // → panel d341–d372 fb (checkmark)
DIGITAL_OUTPUT  Zone_Is_Anchor[32]    // → crosspoint select + panel d501–d532 fb (brass bar); one high at a time
ANALOG_OUTPUT   Anchor_Zone           // 1–32 (for debugger / other logic)
ANALOG_OUTPUT   Group_Count           // 1–32

ANALOG_OUTPUT   Zone_Source[32]       // → zone N's analog route: 1–80 = source, 0 = off
DIGITAL_OUTPUT  Zone_Route_Pulse[32]  // pulses each time zone N is routed, even to the source it already has
DIGITAL_OUTPUT  Zone_Off_Pulse[32]    // pulses when Power Off covers zone N

INTEGER_PARAMETER Default_Zone        // 1–32: checked (and anchor) at startup. Set per panel to its home zone
```

### Logic
- **Toggle zone N:**
  - Not in the group: add it and record the order it joined.
  - In the group: remove it, unless it's the last one. The last zone stays checked (decision A).
- **Anchor** = the zone that's been in the group longest. It's recalculated on every add or remove. `Zone_Is_Anchor[]` is like an interlock, with exactly one output high.
- **Source_Press[s]:** for each zone in the group, set `Zone_Source[N] = s`, then pulse `Zone_Route_Pulse[N]`.
- **Power_Off press:** for each zone in the group, set `Zone_Source[N] = 0`, then pulse `Zone_Off_Pulse[N]`. The group stays as it is.
- The group isn't saved. After a processor reboot it starts as just `Default_Zone`.

**Why `Zone_Route_Pulse` exists:** if Patio was on source 3 and got turned off from a keypad, re-sending analog 3 may not show up as a change. The pulse fires on every route. Use it for any "turn the zone on" logic, such as amp power or default volume.

---

## SIMPL Windows wiring (step by step)

**Save a copy of the current program first** (File → Save As → `..._pre-grouping.smw`).

1. **Add the module.** Put `MS Music Group v1.0.usp` in the program folder, then drop one instance into the panel's music logic. Set its `Default_Zone` parameter to the panel's home zone (1–32).
2. **Group toggles:** wire the panel's `d341`–`d372` press signals to `Zone_Toggle[1..32]`, and `Zone_In_Group[1..32]` back to `d341`–`d372` feedback.
3. **Anchor replaces zone select:** wherever the panel's `d501`–`d532` press signals go today (the interlock or the crosspoint select inputs), wire `Zone_Is_Anchor[1..32]` there instead. Each one goes high when its zone becomes anchor, which looks just like the old press.
   - Wire `Zone_Is_Anchor[1..32]` to the `d501`–`d532` feedback too, unless the crosspoint's own "connected" feedback already drives them.
4. **Source presses leave the crosspoint:**
   - On the control-crosspoint side, take the press inputs for `d401`–`d480` off (leave them empty or tie to 0). Wire the panel's `d401`–`d480` presses to `Source_Press[1..80]` instead.
   - **Keep** the `d401`–`d480` feedback coming from the crosspoint. That's what lights the anchor's current source.
5. **Power Off leaves the crosspoint:** take the panel's `d400` press off the crosspoint and wire it to `Power_Off`. `d400` feedback stays as it is.
6. **Per-zone routing** (×32, a good place for copy/paste with signal names like `Zone01_Src`):
   - `Zone_Source[N]` → zone N's matrix output analog (input select).
   - `Zone_Route_Pulse[N]` → zone N's "on" logic (amp on, default volume, wake the streamer), if any.
   - `Zone_Off_Pulse[N]` → zone N's off logic.
7. **Leave alone:** vol up/down/mute (`d391`–`d393`) and `a400` stay on the crosspoint and follow the anchor. The Global Volume rail and `d619` All Off don't change.

Before trying the panel, check it in SIMPL Debugger: pulse `Zone_Toggle[1]`, `[2]`, `[3]`, then `Source_Press[1]`. You should see `Zone_Source[1..3] = 1` and three route pulses.

---

## Panel changes

| File | Change |
|---|---|
| `app/index.html` | Each of the 32 music drawer rows gets `data-group="341"`…`"372"` and a checkmark icon. The drawer header gets a **Done** button. |
| `app/services/music.js` | A row tap pulses `data-group` (no longer `data-select`) and **no longer closes the drawer**. `data-group` fb → `.in-group` (checkmark). `d501`–`d532` fb → `.selected` (brass bar = anchor), unchanged. Done → `closeRoomDrawer()`. Header title becomes the anchor's name + `+N`, where N counts the other checked zones (the panel counts `d341`–`d372` itself, so no extra join is needed). Update the join comment at the top of the file. |
| `app/assets/theme/custom.css` | Checkmark style (gold check on cream/charcoal) and Done button style. Done is hidden at ≥900px, where the sidebar is permanent. `+N` is plain text on TSW and a pill badge on phone. |
| `JOINS.md` | Replace the out-of-date Music section with the current map from `music.js`, the new joins, and these wiring notes. |
| `simpl/MS Music Group v1.0.usp` | New. The SIMPL+ module. |

Source buttons, Power Off, transport and volume need **no panel changes**. Only their SIMPL path moves.

---

## Build order
1. Write the SIMPL+ module. You compile it in SIMPL Windows and check it in Debugger (steps 1–7 above).
2. Make the panel changes, then `npm run xpanel` → `msch5.ch5z`.
3. Load the new SIMPL program and the new `.ch5z` **together**. A new panel with old SIMPL (or the reverse) won't match.

## Decisions (resolved 2026-10-13)
- **A. The group is never empty**, like every other page. The last checked zone can't be unchecked, and after a reboot the module starts with `Default_Zone` checked. (An empty group with a "No zone selected" screen was built first, then dropped the same day.)
- **B. Header** `"Kitchen +4"` on TSW. On iPhone, `Kitchen` plus a small `+4` pill badge.
- **C.** The group survives Power Off and page changes, but not a processor reboot (it resets to `Default_Zone`).

## Rollback
- **Panel:** `git checkout pre-music-grouping`, then rebuild (or `git revert` the grouping commits on `main`).
- **SIMPL:** the `..._pre-grouping.smw` you saved in step 0. **The git tag doesn't cover the SIMPL program.**

## What I can't verify from here
- I can't compile the SIMPL+ module (no SIMPL Windows on this Mac). Expect to send me any compile errors.
- I can't test against the processor. In the browser preview I can only check layout and taps, using the dev shim.
