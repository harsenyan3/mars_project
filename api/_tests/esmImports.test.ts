// @vitest-environment node
// Vercel runs api/ as native ES modules ("type": "module"), compiled file by file, so every
// relative import needs an explicit .js extension or the function crashes with ERR_MODULE_NOT_FOUND.
// Vitest and tsc resolve extensionless imports, so only this test catches a missing one.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = join(__dirname, '..', '..');
const SHARED_SRC = ['src/data/site.ts', 'src/utils/contactValidation.ts', 'src/utils/formatPhone.ts'];

function serverFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === '_tests' ? [] : serverFiles(path);
    return path.endsWith('.ts') ? [path] : [];
  });
}

test('every relative import in server code ends in .js', () => {
  const files = [...serverFiles(join(root, 'api')), ...SHARED_SRC.map((f) => join(root, f))];
  const bad = files.flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(/from\s+['"](\.{1,2}\/[^'"]+)['"]/g)]
      .map((m) => m[1])
      .filter((spec) => !spec.endsWith('.js'))
      .map((spec) => `${relative(root, file)}: ${spec}`),
  );
  expect(bad).toEqual([]);
});
