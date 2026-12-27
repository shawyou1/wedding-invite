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

## Admin: hide gallery photos (Oracle Cloud VM)

This branch (`oracle-cloud-vm`) is configured for hosting on an Oracle Cloud Linux VM (`opc@129.225.92.218`) with zero npm dependencies.

- `server.mjs` serves `index.html`, `styles.css`, and `script.js`, and exposes `/api/hidden-photos` backed by a local JSON file (`./data/hidden-photo-ids.json`).
- `deploy/wedding-invite.service` keeps the server running with `systemd`.
- `deploy/Caddyfile` proxies port `80` (or HTTPS with a domain) to `127.0.0.1:3000`.

### Deploy on `opc@129.225.92.218`

1. **Install Node.js (v18+) and Caddy on the VM:**
   ```bash
   sudo dnf install -y nodejs git
   sudo dnf copr enable -y @caddy/caddy
   sudo dnf install -y caddy
   ```

2. **Copy or clone this branch to `/opt/wedding-invite`:**
   ```bash
   sudo mkdir -p /opt/wedding-invite
   sudo chown opc:opc /opt/wedding-invite
   git clone -b oracle-cloud-vm https://github.com/shawyou1/wedding-invite.git /opt/wedding-invite
   cd /opt/wedding-invite
   cp .env.example .env
   nano .env   # set a strong ADMIN_PASSWORD
   ```

3. **Enable and start the app service:**
   ```bash
   sudo cp deploy/wedding-invite.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable --now wedding-invite
   ```

4. **Configure Caddy as reverse proxy:**
   ```bash
   sudo cp deploy/Caddyfile /etc/caddy/Caddyfile
   sudo systemctl enable --now caddy
   ```

5. **Open HTTP/HTTPS ports on the VM firewall:**
   ```bash
   sudo firewall-cmd --permanent --add-service=http
   sudo firewall-cmd --permanent --add-service=https
   sudo firewall-cmd --reload
   ```
   Also allow inbound TCP port `80` (and `443` if using a domain) in your **Oracle Cloud VCN → Security Lists → Ingress Rules**.

### Using the admin panel

- Open `http://129.225.92.218` (or your domain).
- Click the subtle lock icon in the bottom-left corner of the footer (or press `Ctrl+Shift+A` / `Cmd+Shift+A`).
- Enter `ADMIN_PASSWORD` to unlock, toggle photos between **Visible** and **Hidden**, and click **Save changes**.
- Hidden photo IDs are stored in `/opt/wedding-invite/data/hidden-photo-ids.json` and filtered out before the guest gallery creates `<img>` elements.

### Local test

```powershell
node server.mjs
```
Then open `http://127.0.0.1:3000`.
