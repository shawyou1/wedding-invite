# अनुभूति और शुभम / Anubhuti & Shubham — Wedding Invitation

A responsive, animation-rich Hindi-English wedding invitation made with plain HTML, CSS, and JavaScript. No build tools or packages are required.

## View it

Open `index.html` in a browser. To edit in VS Code, open the folder and use any static-file preview extension if desired; the page itself does not need a server.

## Customize before sharing

Names, date/time, venue, address, and schedule are sample details in `index.html`. Update the countdown target near the top of `script.js` to match the wedding date and time.

The page is currently tailored for an Indian wedding in Motihari, Bihar. Replace the placeholder venue/address and sample 6:30 pm–7:30 pm schedule with the final wedding details before sharing.

Motion includes a live countdown, scroll-reveal entrances, drifting floral artwork, and card tilt. System reduced-motion preferences are respected.

The gallery reads image IDs from Google Drive and displays their thumbnails; no photo files are stored in this project. The included `drive-gallery-api.gs` Apps Script lists every image in the shared folder, so newly added photos are included automatically on the next page load.

To activate the gallery:

1. Create a project at [script.google.com](https://script.google.com) and paste in `drive-gallery-api.gs`.
2. Deploy it as a web app that executes as your account and is accessible to anyone. Authorize the requested Drive access when prompted; the script only reads the folder's image names and IDs.
3. Verify the deployed web app URL is configured as `galleryApiUrl` near the bottom of `script.js`.
4. Keep the Drive photos viewable by your guests. Uploading more images directly into the folder requires no code or redeployment; the gallery refreshes the list on each page load and paginates 10 at a time.
