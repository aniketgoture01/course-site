# TODO

## Play previews in Safari on a Mac

Chrome and Firefox play the lessons with the Widevine setup already on the VdoCipher account. Safari on a Mac shows this inside the player until FairPlay is actually serving licenses:

> Browser failed. Please view in updated Google Chrome browser

The site already requests a playback code and loads `https://player.vdocipher.com/v2/`. No further change in this repo turns Safari on.

The lesson checked on 31 Dec 2026 is ready in VdoCipher and still fails in Mac Safari:

- Lesson: Welcome and what you will learn
- Video ID: `8797c784abb0406989fab340118f2417`
- VdoCipher title: `file_example_MP4_1280_10MG.mp4`
- Encrypted file type: CBCS

Finish FairPlay in the VdoCipher account:

1. Open https://www.vdocipher.com/dashboard/config/fairplay and confirm FairPlay is active, not only that the request was started.
2. FairPlay stays off until Apple’s deployment package is installed. Send the certificate, the private key, and the provisioning data to info@vdocipher.com. Wait until VdoCipher confirms they are in place. If that mail already went out, reply on the same thread and ask them to confirm this video plays in Mac Safari.
3. After they confirm, open the course page in Safari and press Play again. Keep the same video ID.
4. If VdoCipher says the file was encoded before FairPlay was turned on, upload it once more so they reprocess it, then paste the new video ID into the lesson in Admin.

Until then the site shows Mac Safari users a notice (`components/BrowserNotice.tsx`). Remove it once Safari plays the video.

iPhone and iPad Safari can play without that package. The live site must be served over HTTPS.
