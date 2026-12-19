# Chakri Circular

A job finder and circular board for Bangladesh, in English and Bangla. Needs Node 24 or newer; there is nothing to install.

    npm start      # http://localhost:3000
    npm test

- **Moderation:** new and edited circulars stay hidden until approved at `/admin`. The admin key is created on first start in `data/admin-key.txt`.
- **Employers** have no accounts. After posting they get a private link to edit or delete the circular.
- **Adding many circulars:** list them in a file like `circulars/2026-12.js`, then run `node import.js circulars/2026-12.js` while the site is running. Posts made with the admin key go live at once.
- **Data** is in `data/` (SQLite database and uploaded files). Back up that folder.
- **Automatic checking:** while the site runs, it reads the official pages in `sources.js` every 10 minutes and publishes new posts at once. `/admin` shows when each was last read and any error. To hide an automatic post, reject or delete it; it won't come back.
- **Private by default online:** when the site runs behind a proxy (`TRUST_PROXY=1`) or on an outside address, every page needs a password. It is created on first start in `data/site-password.txt`; edit that file and restart to change it. Any user name works. `PUBLIC=1` removes the lock; `PRIVATE=1` turns it on for a local run.
- **Settings** (environment variables): `PORT`, `HOST` (default `127.0.0.1`, this computer only), `AUTO_APPROVE=1` to skip moderation, `TELETALK=0` to stop reading Teletalk’s government job list, `CHECK_MINUTES` (default 10, minimum 5), `TRUST_PROXY=1` when behind a proxy, `SEED=1` to fill a new database with made-up samples.

To put it online, see [DEPLOY.md](DEPLOY.md). The free Cloudflare version runs the same site (`core.js`) through `cloud/worker.js`.

## Job assistant

`/assistant` reads a CV (PDF, Word .docx or text) or a short description and lists the open jobs that fit.

- A free language model reads the text. The rules in `public/match.js` choose the jobs, so the model can't invent one.
- **Default model:** Qwen3 4B in [Ollama](https://ollama.com) on the same computer. Ollama must be running. Get the model once with `ollama pull qwen3:4b`.
- **Another provider:** any service with an OpenAI-style address works. Set `AI_URL`, `AI_MODEL` and `AI_KEY`. CV text then goes to that company, and the page says so.
- **No model:** set `AI=0`, or leave Ollama closed. The page falls back to the built-in rules.
- CV files stay in the visitor's browser. Only the text is sent, without emails and Bangladeshi mobile numbers, and the site doesn't save it.
- Scanned or photographed CVs can't be read.
