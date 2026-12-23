# Terminal Green for Scanline Clinic

## Product

Scanline Clinic is a small diagnostic desk for computing students learning error correction. A single damaged pixel makes the task concrete: use two independent parity readings to find and repair it.

## Composition

The opening viewport is a two-column workbench. A narrow intake rail frames the case, signal state and two actions; a larger instrument panel gives the raster and checksum lamps visual priority. Below it, a field note explains why the crossing identifies the fault. The footer returns to the guide rather than imitating generic marketing navigation. At narrow widths, the case and actions precede the full-width diagnostic instrument.

## Type and materials

JetBrains Mono gives the raster, case ID and checksum values a common instrument language. The background is near-black green; mint marks active pixels and the primary action. Dashed rules, square pixel cells, faint scan lines and restrained phosphor glow establish the terminal material. Orange indicates a failed checksum, so failure is not conveyed by hue alone: its label and position remain visible.

## Interaction

Run checks to reveal faulty row and column checks. Their intersection identifies the one corrupted pixel. Select the pixel to flip it and run checks again to verify. Reset restores the initial scan. Native buttons support keyboard activation and announce their row, column and state; the status region describes each step. Reduced-motion preferences disable smooth scrolling.

## Eidova adaptation

The `eidova.css` adapter applies a terminal-green product shell: monospaced display hierarchy, ruled header and footer, single-column content, stacked theme records and a scanline treatment for the home visual. It changes layout and material presentation while leaving Eidova’s actual copy, routes, catalog actions and saved state intact.
