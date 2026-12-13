import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const FRONTEND_ROOT = resolve(process.cwd());
const SECRET_PATTERN = /STAGEPASS-ADMIN|ADMIN_ACCESS_CODE|ADMIN_PASSWORD|ADMIN_TOTP|Demo secret/;

function collectFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    return statSync(path).isDirectory() ? collectFiles(path) : [path];
  });
}

/** Every text asset that could reach a browser. */
function clientAssets(): string[] {
  return [
    ...collectFiles(join(FRONTEND_ROOT, 'src')),
    ...collectFiles(join(FRONTEND_ROOT, 'dist')),
    join(FRONTEND_ROOT, 'index.html'),
  ].filter((path) => /\.(tsx?|jsx?|html|css|json)$/.test(path));
}

describe('no secrets in the client', () => {
  it('ships no shared admin code, password or TOTP key', () => {
    const offenders = clientAssets().filter((path) =>
      SECRET_PATTERN.test(readFileSync(path, 'utf8')),
    );

    expect(offenders).toEqual([]);
  });

  it('declares no VITE_-prefixed admin secrets', () => {
    const envFiles = readdirSync(FRONTEND_ROOT)
      .filter((entry) => entry === '.env' || entry.startsWith('.env.'))
      .map((entry) => join(FRONTEND_ROOT, entry));
    const offenders = envFiles.filter((path) => /VITE_.*(SECRET|PASSWORD|ADMIN)/i.test(readFileSync(path, 'utf8')));

    expect(offenders).toEqual([]);
  });
});
