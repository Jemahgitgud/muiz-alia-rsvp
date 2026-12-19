# Wedding RSVP

The charcoal-and-gold Version 2 in [`github-pages-site-v2/`](github-pages-site-v2/) is the primary invitation. Version 1 in [`github-pages-site/`](github-pages-site/) is preserved as a backup. The existing guest-facing URL remains <https://jemahgitgud.github.io/muiz-alia-rsvp/>. Google Apps Script remains the backend: it validates RSVP submissions and appends them to the `RSVP MAT` spreadsheet.

Version 2 contains the 13 March 2027 event details, Alia and Mu'iz's names, the parents' names, venue information, and the existing RSVP backend.

## Set up the Apps Script backend

1. Open the `RSVP MAT` spreadsheet and choose **Extensions → Apps Script**.
2. Copy the files from [`google-apps-script/`](google-apps-script/) into the Apps Script project. The existing HTML files can remain there; the GitHub Pages site uses its own static HTML, CSS, JavaScript, and audio asset.
3. Run `setupSheet` once and approve spreadsheet access.
4. Deploy as a web app with **Execute as: Me** and **Who has access: Anyone**. Copy the deployed URL ending in `/exec`.
5. Paste that URL into `window.RSVP_WEB_APP_URL` in `github-pages-site-v2/config.js`.

## Publish the invitation

Follow [`github-pages-site-v2/README.md`](github-pages-site-v2/README.md) to publish the primary site. The existing guest-facing URL remains `https://jemahgitgud.github.io/muiz-alia-rsvp/`; publish the Version 2 changes to that GitHub Pages repository for the live page to reflect them. Use that invitation URL for guest sharing; the Apps Script URL is the backend endpoint, not the invitation link.

## RSVP troubleshooting

If a test RSVP does not appear in the sheet, check the Apps Script **Executions** page for the failed `doPost` run. Confirm the deployment is current, executes as you, and is accessible to anyone.

## Publish backend updates

After editing Apps Script code, open **Deploy → Manage deployments**, edit the web app deployment, choose **New version**, and deploy it before publishing the matching front end. The RSVP client and backend must be updated together: the client sends a unique submission ID, and the backend echoes it to confirm that the reply was saved. If only one side is updated, the sheet write may succeed while the page reports that it could not confirm the submission. The backend upgrades the legacy 8-column Message/Phone/Public wish layout, migrates the Message column into the expected position, and treats identical RSVP details as one entry; changing wish consent updates that matching entry. If legacy and current message cells conflict, it preserves the legacy value and temporarily removes public-display consent from that row until reviewed. Wishes consented with the legacy anonymous option remain name-free; the new named opt-in allows the public feed to show both the guest's name and wish. It stores phone numbers, migrates the old Email header to Email (legacy), and only publishes content guests explicitly allow. Static front-end updates are published by committing changes to the GitHub Pages repository.
