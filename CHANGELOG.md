# Changelog

What changed in each version of [reviewapp-annotate](https://www.npmjs.com/package/reviewapp-annotate). Until 1.0, a minor version can have breaking changes.

## [0.9.0] - 2026-12-23

### Added

- Screenshots show images from other sites that send no CORS headers. The server fetches them, for signed-in reviewers only: public URLs, images only, up to 10MB. `imageProxy: false` turns it off, which you should do if the server can reach private hosts it shouldn't fetch.

### Changed

- Screenshots are made with [snapdom](https://github.com/zumerlab/snapdom) instead of html2canvas-pro, so they're much closer to what the browser shows: video and canvas frames, iframes from the same site, filters, 3D transforms, and form fields as they've been filled in.
- The widget is bigger: about 150KB gzipped, up from 87KB.

### Fixed

- A reply can't be edited or deleted until it has been saved. Doing it sooner failed.

## [0.8.0] - 2026-12-10

### Changed

- **Breaking for custom providers:** `parseUrls` is now called once per PR, with its repo, number, state, head branch and the bodies of `botLogins`' comments. A host that names its previews by branch can be found without a comment.
- `botLogins` is optional.
- A provider that throws is reported to `onError` and skipped.

## [0.7.0] - 2026-11-10

### Added

- Drive the widget from your own toolbar: with `data-launcher="external"` on the script tag it draws no button, and `window.reviewappAnnotate` reports its state and does what the button would. The list opens beside your toolbar's button.

## [0.6.0] - 2026-10-30

### Changed

- The bar is now a round button that adds a comment, with a count badge (a lock when signed out). While adding a comment, a list button beside it opens everyone's comments.
- The comments list closes on a press outside it, or Escape.
- The hint while selecting is see-through, and stays on screen on phones.

### Fixed

- Dragging the button and pins works on touch screens, and nothing is left looking grabbed or hovered after a touch.

## [0.5.0] - 2026-10-21

### Added

- `onEvent`, called after a thread, a reply or a thread being ticked off is saved to the PR, and `waitUntil` to keep it running after the response.
- `reviewapp-annotate/slack`: `slackNotifier` turns those events into Slack direct messages.

### Fixed

- A comment is anchored to what's inside its rectangle, instead of to `<body>` when the drag strayed past an element.

## [0.4.2] - 2026-10-19

### Fixed

- Signing in works on Cloudflare review apps with two addresses on the comment's "Preview URL:" line.

## [0.4.1] - 2026-10-19

### Changed

- A thread's hidden data in the PR comment is about 12% smaller.

## [0.4.0] - 2026-10-19

### Added

- `images`: store screenshots and pasted images in your own storage with a function, or on a branch of the repo with `{ branch }` (the default).

### Changed

- **Breaking:** `images: { branch }` replaces `assetsBranch`.
- Images are named with a full random UUID, so their addresses can't be guessed.

## [0.3.0] - 2026-10-19

### Added

- Draw on the selected area while commenting; the drawing is part of the screenshot.
- Threads show their screenshots and pasted images.
- Resolve threads and reply from the PR comment on GitHub, by hand or with an agent. A hidden note in the comment says how.
- Long reviews continue in a new PR comment, to stay under GitHub's size limit.

### Changed

- The bar shows when it's saving and when something fails, with a Retry, instead of toasts.

### Fixed

- The comment box never covers the selected area.

## [0.2.0] - 2026-10-19

### Added

- Drag a pin to move its thread.

### Changed

- Resolved threads have no pin; they're in a Resolved section of the list.
- A pin's pointed corner marks the top left of its area, and open threads sit below the area.

## [0.1.0] - 2026-10-19

Initial release.

[0.9.0]: https://github.com/wyattades/reviewapp-annotate/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/wyattades/reviewapp-annotate/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/wyattades/reviewapp-annotate/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/wyattades/reviewapp-annotate/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/wyattades/reviewapp-annotate/compare/v0.4.2...v0.5.0
[0.4.2]: https://github.com/wyattades/reviewapp-annotate/compare/v0.4.1...v0.4.2
[0.4.1]: https://github.com/wyattades/reviewapp-annotate/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/wyattades/reviewapp-annotate/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/wyattades/reviewapp-annotate/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/wyattades/reviewapp-annotate/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/wyattades/reviewapp-annotate/releases/tag/v0.1.0
