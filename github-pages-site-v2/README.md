# Primary GitHub Pages invitation

## Version 2 (primary)

The version 2 folder uses a charcoal-and-gold visual theme inspired by the supplied video. It includes the main couple and parent names, the 13 March 2027 event date, the 11:30 AM–4:00 PM time, and the Muzium Negeri Terengganu venue. The supplied `assets/cover-pattern/BG.svg` provides a non-repeating full-page ornament layer over a solid charcoal base, with a continuous one-way SVG-filter wave distortion; the cover, details, and RSVP panels are transparent with gold outlines. The supplied `assets/cover-pattern/Event.svg` provides the full event-section artwork. The full supplied `assets/cover-pattern/Cover.svg` is used for the cover design; its ornament paths draw outward in staggered branches while its text fades in. The supplied `assets/cover-pattern/Details.svg` provides the formal family details panel, with its ornaments and frame drawing in before the text fades in and equivalent semantic text retained for assistive technology. Cormorant Garamond supplies the elegant event and couple-name serif; Playlist Script remains the cover script, with a bundled Dancing Script fallback for devices without it. After opening, guests start at the invitation cover and scroll down to the RSVP form. Invitation sections animate into view as guests scroll.

This folder is the primary static wedding invitation front end and contains its audio assets. Version 1 remains as a backup in `../github-pages-site/`. Google Apps Script remains the RSVP backend and writes submissions to the configured Google Sheet.

## Configure the Apps Script endpoint

1. In Apps Script, open **Deploy → Manage deployments** and copy the web app URL ending in `/exec`.
2. Set `window.RSVP_WEB_APP_URL` in `config.js` to that full URL. The deployment must execute as you and allow access to anyone.
3. Keep the Apps Script `doPost` function deployed. The page submits the RSVP form to it through a hidden iframe.
4. Fill in the two `phone` values in `window.RSVP_CONTACTS` in `config.js` when the contact numbers are ready. The Hubungi kami button in the RSVP section opens an animated dialog with two phone placeholders until then. `window.RSVP_LOCATION_URL` is preconfigured for Muzium Negeri Terengganu in Kuala Terengganu.

## Publish with GitHub Pages

1. Keep using the existing GitHub Pages repository and its current public URL: <https://jemahgitgud.github.io/muiz-alia-rsvp/>. Anyone who can access the public invitation can also download the MP3 included in the repository.
2. In the repository, open **Settings → Pages**. Select **Deploy from a branch**, choose the `main` branch and `/ (root)`, then save.
3. The existing URL is already set in `index.html` as `og:url`. Leave it unchanged when publishing to this site; update it only if the site moves to a different URL.
4. Commit and push the Version 2 changes to the existing repository, then wait for Pages to publish them.
5. Test the public URL on a phone: tap the wax seal, confirm the music starts, then submit a test RSVP and verify it appears in the sheet.

The Event artwork's location button opens Google Maps directly, using `window.RSVP_LOCATION_URL`; equivalent event details remain available to assistive technology. The contact action in the RSVP introduction opens an animated dialog with the configured phone numbers. The background track is served from `assets/background-music.mp3`; guests can control it using the music button at the top of the invitation.

Use the GitHub Pages URL for TinyURL and sharing. Keep using the Apps Script `/exec` URL only as the backend configured in `config.js`.
