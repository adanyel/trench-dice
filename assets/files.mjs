// Writes the version and the hash of every file into files.json, after any other change to the app.
// usage: node assets/files.mjs APP_DIR VERSION
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const [app, version] = process.argv.slice(2);
if (!version) throw new Error('usage: node assets/files.mjs APP_DIR VERSION');
const { files } = JSON.parse(readFileSync(`${app}/files.json`, 'utf8'));
for (const file of Object.keys(files)) {
  files[file] = createHash('sha256').update(readFileSync(`${app}/${file === './' ? 'index.html' : file}`)).digest('hex').slice(0, 16);
}
writeFileSync(`${app}/files.json`, `${JSON.stringify({ version, files }, null, 2)}\n`);
