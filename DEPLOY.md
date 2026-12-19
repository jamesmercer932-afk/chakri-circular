# Hosting for free

The site keeps its database in a file and checks job pages every few minutes. It needs a host that keeps files and never sleeps. Free plans that sleep or wipe files (Render's free web service, for example) would lose your circulars and stop the checks.

**Anyone with the address can use the site.** Only the admin page needs the admin key, which never leaves `data/`. Keep it secret: whoever has it can approve and delete circulars.

## Code on GitHub

GitHub keeps a copy of the code; it can't run the site. `data/` (jobs and admin key) is never uploaded.

1. On https://github.com/new, name it, choose Public or Private, and leave the README, .gitignore and licence boxes empty.
2. In the project folder, with your own names in the address:

       git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
       git push -u origin main

   Git opens a GitHub sign-in window the first time.

## Option 1: Cloudflare's free plan (no card)

Always on, keeps its data, checks the job pages every 10 minutes, and needs no payment card. The site runs inside one Cloudflare "Durable Object" with its own database. The free plan allows 100,000 requests a day; past that, requests fail until 06:00 Bangladesh time. They are never billed. The address ends in `workers.dev`. The job assistant uses Cloudflare's free Qwen 3.8 27B model. The site stops using it at about 8,000 of the 10,000 free daily AI units (roughly 70 CV reads), then uses its built-in rules until 06:00 Bangladesh time. Set `AI_OFF` to `1` in the Worker's settings to keep CV text away from the model.

1. **Account.** Sign up at https://dash.cloudflare.com/sign-up. Don't add a card or pick a paid plan.
2. **Tools**, once, in the project folder: `npm install`
3. **Sign in** from this PC: `npx wrangler login` (opens Cloudflare in the browser).
4. **Admin key**, made once in `data/cloud-secrets.json`: `node cloud/secrets.js`
5. **Put it online:** `npx wrangler deploy --secrets-file data/cloud-secrets.json`. It prints the address.
6. **Move your jobs and files:** `node cloud/move.js https://THE-ADDRESS`. Jobs only go into an empty site, so running it twice is safe.
7. **Check it:** `node cloud/check.js https://THE-ADDRESS`. Every line must start with `ok`.

If the admin key is missing on Cloudflare, every page says "This site is not set up yet." To change the key, edit the file and run step 5 again. Update the site after code changes with step 5. Cloudflare keeps 30 days of database history, but you should still keep `data/` on your PC.

## Option 2: show people today, from your own PC

Free, no account. The site is online only while your PC and both windows are running, and the address changes each time.

1. Install Cloudflare's tunnel program: `winget install --id Cloudflare.cloudflared`
2. In one window, in the project folder: `$env:TRUST_PROXY='1'; npm start`
3. In another window: `cloudflared tunnel --url http://localhost:3000`
4. Share the `https://….trycloudflare.com` address it prints.

## Option 3: always on, with a free Google Cloud server (needs a card)

Google's free tier includes one small `e2-micro` server a month in certain US regions. Google decides the limits and can change them: read https://docs.cloud.google.com/free first, and set a billing alert so a mistake can't cost you much.

1. **Create the server.** Compute Engine > Create instance. Machine type `e2-micro`, a free-tier US region, Debian, a *standard* persistent disk of 30 GB or less. Tick "Allow HTTP traffic" and "Allow HTTPS traffic".
2. **Get a web address.** Use a domain you own, or a free subdomain from a service such as duckdns.org. Point it at the server's external IP.
3. **Make a zip of the project** on your PC, in the project folder. This includes `data`, which holds your circulars and admin key, so never share the zip or put it on GitHub. Stop the site first.

       Compress-Archive -Path * -DestinationPath "$HOME\Desktop\jobs.zip"

4. **Upload it.** Press SSH beside the server in the Google console, then "Upload file" and pick `jobs.zip`.
5. **Install everything.** In that SSH window:

       sudo apt-get update && sudo apt-get install -y unzip curl caddy
       curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
       sudo apt-get install -y nodejs
       sudo useradd --system --create-home --home-dir /srv/jobs jobs
       sudo unzip jobs.zip -d /srv/jobs && rm jobs.zip
       sudo chown -R jobs:jobs /srv/jobs && sudo chmod 700 /srv/jobs/data

6. **Keep it running.** Create `/etc/systemd/system/jobs.service` (`sudo nano /etc/systemd/system/jobs.service`):

       [Unit]
       Description=Job board
       After=network-online.target
       Wants=network-online.target

       [Service]
       User=jobs
       WorkingDirectory=/srv/jobs
       Environment=TRUST_PROXY=1
       ExecStart=/usr/bin/node server.js
       Restart=always

       [Install]
       WantedBy=multi-user.target

   Then: `sudo systemctl daemon-reload && sudo systemctl enable --now jobs`

7. **Turn on HTTPS.** Replace everything in `/etc/caddy/Caddyfile` with this, using your own address:

       your-address.duckdns.org {
           reverse_proxy 127.0.0.1:3000
       }

   Then: `sudo systemctl restart caddy`. Caddy gets the HTTPS certificate itself.

8. **Check it.** Open the address in a browser. The admin key is in `sudo cat /srv/jobs/data/admin-key.txt`.

**Backups:** stop the site (`sudo systemctl stop jobs`), copy `/srv/jobs/data` somewhere safe, start it again.

`TRUST_PROXY=1` is only for running behind Caddy or the tunnel. Without it, all visitors share one posting limit. With it but no proxy in front, people could dodge the limit.
