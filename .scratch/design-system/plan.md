# Design system: one place for every colour, font, size, radius and shadow

Status: needs-info (waiting for the owner's go, asked 2026-10-23)

Decision: `docs/decisions/2026-10-23-design-system.md`.

## Measured on 2026-10-23 (583 files in app/, components/, lib/, hooks/)
- Already reading theme variables: about 1,430 uses in 193 files.
- Hardcoded greys (`zinc-*`, `gray-*`, ...): about 1,950 uses in 185 files.
- Hardcoded orange (`orange-*`): 160 uses in 48 files.
- Hex colours in code (`#ff6b00`, `#020202`, ...): 231 uses in 46 files.
- White or black with opacity (`bg-white/5`, ...): 293 uses in 83 files.
- Ad-hoc text sizes (`text-[13px]`): 207. Seven different corner radii in use.
- Raw `<button>` elements instead of `components/ui/button`: 54 files.
- Status colours (green, red, amber, ...) stay as they are unless they are brand colours.

## Phases
1. Define tokens (lead): `styles/tokens/colors.css`, `typography.css`, `spacing.css`,
   `radius.css`, `shadows.css`, imported by `app/globals.css` (Tailwind 4 `@theme`).
   Role names (page, surface, raised, border, text, text-muted, action, success, warning,
   danger). Values equal today's look exactly. Dark only for now; names ready for a light look.
2. Convert with no visible change, marketing pages first, then the dashboard: hardcoded
   colours, sizes and radii to tokens; raw buttons to `components/ui/button`.
3. Guard: a check in `scripts/ultimate-check.sh` that fails on new hardcoded colours.
4. Verify: screenshots of the main pages before and after each batch, compared side by side.
5. Only then: the owner chooses the new look, changed in the token files.

## Progress
- 2026-10-23: plan agreed with the owner, not started.
