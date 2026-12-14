import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const outputDirectory = path.resolve('dist');
const markers = [
  ['STAGE', 'PASS'].join(''),
  ['ADMIN', 'PASSWORD'].join('_'),
  ['ADMIN', 'ACCESS', 'CODE'].join('_'),
  ['ADMIN', 'EMAIL'].join('_'),
  ['JWT', 'SECRET'].join('_'),
  ['DATABASE', 'URL'].join('_'),
  ['PRIVATE', 'API', 'TOKEN'].join('_'),
];
const forbidden = new RegExp(markers.join('|'));

async function findFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const location = path.join(directory, entry.name);
      return entry.isDirectory() ? findFiles(location) : [location];
    }),
  );
  return nested.flat();
}

const files = (await findFiles(outputDirectory)).filter((file) => /\.(?:html|js|mjs)$/i.test(file));
if (!files.length) {
  throw new Error('No built HTML or JavaScript files found; run the frontend build first.');
}

const matches = [];
for (const file of files) {
  const contents = await readFile(file, 'utf8');
  if (forbidden.test(contents)) {
    matches.push(path.relative(outputDirectory, file));
  }
}

if (matches.length) {
  process.stderr.write(`Private credential markers found in: ${matches.join(', ')}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write('Built HTML and JavaScript contain no private/admin credential markers.\n');
}
