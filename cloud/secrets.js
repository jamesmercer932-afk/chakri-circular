// Makes the online site's password and admin key, once, in data/cloud-secrets.json. That folder never goes to GitHub.
import fs from 'node:fs';
import crypto from 'node:crypto';

const file = new URL('../data/cloud-secrets.json', import.meta.url);
const random = () => crypto.randomBytes(18).toString('base64url');
if (fs.existsSync(file)) console.log('Already there: data/cloud-secrets.json');
else {
  fs.mkdirSync(new URL('.', file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ SITE_PASSWORD: random(), ADMIN_KEY: random() }, null, 2), { mode: 0o600 });
  console.log('Created data/cloud-secrets.json');
}
