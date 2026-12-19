# GitHub Pages invitation

> Version 1 backup only. Version 2 is the primary invitation in `../github-pages-site-v2/`; publish from that folder unless you are intentionally restoring Version 1.

This folder contains the static wedding invitation front end and its audio assets. Google Apps Script remains the RSVP backend and writes submissions to the configured Google Sheet.

## Configure the Apps Script endpoint

1. In Apps Script, open **Deploy → Manage deployments** and copy the web app URL ending in `/exec`.
2. Set `window.RSVP_WEB_APP_URL` in `config.js` to that full URL. The deployment must execute as you and allow access to anyone.
3. Keep the Apps Script `doPost` function deployed. The page submits the RSVP form to it through a hidden iframe.
4. Fill in the two `phone` values in `window.RSVP_CONTACTS` in `config.js` when the contact numbers are ready. The Hubungi tab opens an animated dialog with two phone placeholders until then. `window.RSVP_LOCATION_URL` and `window.RSVP_MAP_EMBED_URL` are preconfigured for Perkarangan Muzium Negeri Terengganu.

## Publish with GitHub Pages

1. Create a GitHub repository for the invitation. Anyone who can access the public invitation can also download the MP3 included in the repository.
2. Upload the **contents** of this folder to the repository root: `index.html`, `styles.css`, `client.js`, `config.js`, and `assets/`.
3. In the repository, open **Settings → Pages**. Select **Deploy from a branch**, choose the `main` branch and `/ (root)`, then save.
4. The existing public URL is already set in `index.html` as `og:url`. Leave it unchanged when restoring this version to the existing site; update it only if you publish under a different URL.
5. Test the GitHub Pages URL on a phone: tap the wax seal, confirm the music starts, then submit a test RSVP and verify it appears in the sheet.

The bottom navigation contains Hubungi, Lokasi, and RSVP. Lokasi opens an animated dialog with an interactive OpenStreetMap preview and a separate link to the full Google Maps location. The map is kept off the RSVP form. The background track is served from `assets/background-music.mp3`; guests can control it using the music button at the top of the invitation.

Use the GitHub Pages URL for TinyURL and sharing. Keep using the Apps Script `/exec` URL only as the backend configured in `config.js`.
