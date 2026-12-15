# Common Measure

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated by the Eidova overhaul brief: complete, runnable HTML, CSS and JavaScript source, with local assets and no build dependency.

## Users

Assumed fictional audience: curious readers who prefer short, considered writing about ordinary designed objects. They browse a small independent press catalogue, read original extracts, and keep a local reading desk.

## Product Purpose

Common Measure is an original demonstration press. It publishes fictional short books about the details of everyday places. Success means finding a publication, reading a useful extract, and adding or removing it from a reading desk without losing context.

## Capabilities and Constraints

The catalogue, books, authors and excerpts are fictional original material. The reading desk is saved on the device when storage is available; it remains usable in memory when storage is blocked. There is no purchase, newsletter submission, real-world booking, message sending or live inventory. All information must remain readable without JavaScript.

Invalid saved records are reported without being overwritten on load. Partial records restore known publications and disclose incomplete recovery. Users may explicitly clear an unreadable record, retry a failed clear, or save the recovered list through an add/remove action. A failed empty-list write tries removing only the reading-desk key. If both operations fail, the in-memory desk remains usable with an honest reload warning and a retryable Clear control. Removing desk rows or clearing preserves the existing focus destination.

## Brand Commitments

Preserve the stable Eidova identity `template-html-ppt-editorial-serif`, its Playfair Display typography and its source palette/material character. The standalone website has its own fictional content. The Eidova site adapter preserves actual Eidova content and actions.

## Evidence on Hand

Retained source palette: `source-palette.css`. Unmodified Playfair normal/italic variable fonts and their OFL notice are included locally. Original geometric cover artwork and original English extracts are authored for this demonstration. No testimonials, customers, sales or awards are claimed.

## Accessibility & Inclusion

Use native links, buttons, labelled controls and disclosures. Provide keyboard operation, useful focus, responsive reading order, enlarged-text support and reduced motion. Announce local desk changes without unexpected focus movement.
