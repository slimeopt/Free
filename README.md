# Bookshelf Knowledge — offline landing page snapshot

A self-contained, offline copy of the public Skool community landing page at
`https://www.skool.com/bookshelf-knowledge-7329/about`.

- **Snapshot date:** 29 December 2026
- **Review data timestamp:** `2026-12-29T02:38:13.238Z`
- **Community:** Bookshelf Knowledge (`bookshelf-knowledge-7329`)
- **Owner shown on page:** Adrian Steve Andalesio

Open `index.html` in a modern browser. No web server, build step or network
connection is required to read the page, browse the reviews, view the gallery
or play the preview video.

## What is included

This package covers the **public `/about` landing page only**. Classroom posts,
the community feed, member lists and other logged-in areas are not public and
are not included. Actions that need Skool still open the live site in a new
tab:

| Action | Destination |
| --- | --- |
| Log In | `https://www.skool.com/login` |
| Join (sidebar, mobile bar) | `https://www.skool.com/signup?g=baf3c00da76940f98cd58c007aca51ef` |
| Group name / logo, owner and reviewer profiles | live `https://www.skool.com/...` pages |
| Privacy and terms, Powered by Skool | live `https://www.skool.com/...` pages |

Those links require an internet connection and are the only parts that leave
the offline copy.

## Files

```text
bookshelf-knowledge-site/
├── index.html                  # Landing page markup
├── README.md                   # This file
└── assets/
    ├── css/
    │   ├── fonts.css           # @font-face rules for local Roboto / IBM Plex Sans
    │   ├── site.css            # Landing page styles from the desktop snapshot
    │   └── offline.css         # Local controls, accessibility and mobile layout
    ├── fonts/                  # 4 WOFF2 files (Roboto, IBM Plex Sans subsets)
    ├── img/
    │   ├── avatars/            # 9 local profile photos (8 reviewers + owner)
    │   ├── gallery-1*.png      # Preview image 1 (sm / md / full 8000×4500)
    │   ├── gallery-2*.png      # Preview image 2 (sm / md / full 1460×752)
    │   ├── video-poster.jpg    # Video poster (1280×2276)
    │   ├── group-logo.jpg      # Header logo (128×128)
    │   ├── group-cover.jpg     # Sidebar cover (720×383)
    │   ├── group-favicon.png   # PNG favicon (128×128)
    │   └── favicon.ico         # Original site favicon
    ├── js/
    │   ├── data.js             # Snapshot data: group facts, gallery, 8 reviews
    │   └── app.js              # Local interactions (no network requests)
    └── media/
        ├── preview.mp4         # 20.07 s H.264/AAC preview, faststart
        └── preview.en.vtt      # Original English captions cue
```

## What works offline

- **Save toggle** — click Save to mark the page locally. The heart fills and
  the label changes to Saved. This is a local bookmark only: it is stored in
  this browser under `bookshelf-knowledge-7329:saved` in `localStorage`, does
  not sign in to Skool and does not sync between devices. If the browser blocks
  storage for local files, the toggle still works for the current visit.
- **Gallery** — click the two image thumbnails to switch the main preview.
  Click the main image to open the full-resolution viewer. Use the on-screen
  arrows or the left/right arrow keys to move between images, and close with
  Escape, the close button or the backdrop. The viewer traps keyboard focus
  and returns focus to the gallery button when closed.
- **Preview video** — click the video thumbnail to open the player. The video
  plays from the local MP4 with English captions and a poster. Closing the
  dialog pauses the video and resets it to the start. If the browser blocks
  autoplay, use the player controls.
- **Reviews** — 5 of 8 reviews are shown initially; **See more** reveals all 8.
  The sort button opens a Top / Recent menu (keyboard: Enter/Space, arrow
  keys, Home/End, Escape; clicking outside or tabbing away closes it).
  Long reviews collapse to three lines and show an inline `... See more`
  control that expands the full text.
- **Mobile layout** — at viewports up to 820 px wide the sidebar is hidden,
  cards use the full width and a sticky bottom bar offers Join Free.
- **Keyboard and screen-reader support** — skip link, visible focus rings,
  dialog semantics (`role="dialog"`, `aria-modal`), focus trapping and focus
  restoration, live status messages for Save and review changes.

## Snapshot facts

These values are taken from the public page on the snapshot date and are
**not live**:

- Tagline: “Teaching People how to make Quality AI Content — completely free.”
- Category: AI Video · Language: EN · Free
- Price: Free (completely free, no payment required)
- Members: 263 · Online at capture: 1 · Admins: 1
- Rating: 4.5 · 8 reviews
- Gallery: 2 images + 1 video (20.07 s, 720×1280, H.264 High + AAC-LC)
- Reviews: 8 public reviews with the original Top and Recent order

Review date and membership labels are **frozen at the snapshot time**. For
example, “29d ago” for Ide Gas will not count forward while you read offline.
The visible member count (263) is used consistently in the markup, JSON-LD
structured data and `assets/js/data.js`.

Review order in `assets/js/data.js`:

- **Top:** Pvl Ng, Sai B, Ide Gas, Col Cv, Sajjad Fleih, Ron Dexter,
  Uyj Clips, Hyumwoo Lim
- **Recent:** Ide Gas, Pvl Ng, Hyumwoo Lim, Sai B, Uyj Clips, Sajjad Fleih,
  Col Cv, Ron Dexter

## How it was assembled

- **Source HTML/CSS:** desktop server-rendered snapshot of the public page.
  Next.js runtime data (`__NEXT_DATA__`), AWS WAF/Sentry hooks, third-party
  font requests and HTML comments were removed. Remote image URLs in CSS and
  markup were rewritten to local files.
- **Scripts:** the original application scripts are not included or executed.
  `assets/js/app.js` is a small local reimplementation of the page's
  interactions; `assets/js/data.js` holds the public snapshot data.
- **Video:** the public 720p HLS preview was remuxed to a local progressive
  MP4 (H.264/AAC, faststart) so it can be played without `hls.js` or a network.
  The original caption cue was preserved. H.264/AAC playback is supported by
  current Chrome, Edge, Firefox, Safari and mobile browsers.

## Validation summary

Checked during packaging:

- All local `src`, `href`, `poster`, CSS `url()` and `data.js` asset targets
  exist inside this folder; the stylesheets and HTML contain no remote
  resource requests.
- HTML has no duplicate IDs; every `aria-controls` / `aria-labelledby` /
  `aria-describedby` reference resolves; all external anchors open Skool in a
  new tab with `noopener noreferrer`; all buttons have an explicit `type`.
- Automated DOM interaction checks (happy-dom) cover Save toggling and storage,
  gallery switching, lightbox open/next/prev/wrap/Escape/backdrop/focus
  restore/focus trap, video modal open/close/pause/reset/focus restore/focus
  trap, review render order, See more 5→8, Top/Recent sorting, keyboard
  navigation and outside-click close, overflow collapse/expand, and static
  no-JS fallback.
- Asset checks verify image dimensions and headers, WOFF2 font signatures,
  MP4 top-level boxes (`ftyp`, `moov` before `mdat`), codecs, duration and
  caption cue.

**Not verified:** this package was validated in a simulated DOM, not rendered
in a real desktop or mobile browser. Exact visual spacing, font metrics,
touch behavior and actual audio/video playback should be confirmed by opening
`index.html` on the target device. If a review's last line is clipped tightly,
the collapse threshold is measured from the browser's line-clamp layout.
