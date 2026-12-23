import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// Disabled controls keep the default cursor and drop their hover and active styles (#146): `cursor: not-allowed`
// is never used.
const SRC = join(__dirname, '..');
const THIS_FILE = 'not-allowed-scan.test.ts';

function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return sourceFiles(path);
        return /\.(vue|scss|css|ts)$/.test(name) && name !== THIS_FILE ? [path] : [];
    });
}

describe('no not-allowed cursor', () => {
    it('no file in src mentions not-allowed', () => {
        const files = sourceFiles(SRC);
        expect(files.length).toBeGreaterThan(10);
        const found = files
            .filter((file) => readFileSync(file, 'utf-8').includes('not-allowed'))
            .map((file) => relative(SRC, file));
        expect(found).toEqual([]);
    });
});
