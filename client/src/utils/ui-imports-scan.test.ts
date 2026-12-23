import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

// `components/ui/` is presentational (#187): props in, events out. It never imports from another component folder,
// the store or the router, so any page can use it.
const SRC = join(__dirname, '..');
const UI = join(SRC, 'components', 'ui');

function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return sourceFiles(path);
        return /\.(vue|ts)$/.test(name) ? [path] : [];
    });
}

/** Every module a source imports, re-exports or loads on demand. */
function importedModules(source: string): string[] {
    const pattern = /\bfrom\s*['"]([^'"]+)['"]|\bimport\s*\(?\s*['"]([^'"]+)['"]/g;
    return [...source.matchAll(pattern)].map((match) => match[1] ?? match[2]);
}

function isInside(path: string, dir: string): boolean {
    return path === dir || path.startsWith(dir + sep);
}

/** Whether a file in `components/ui/` may not import `module`. */
function isForbidden(file: string, module: string): boolean {
    if (module === 'vue-router' || module === 'pinia') return true;
    if (!module.startsWith('@/') && !module.startsWith('.')) return false;
    const path = module.startsWith('@/') ? join(SRC, module.slice(2)) : resolve(dirname(file), module);
    if (isInside(path, join(SRC, 'store')) || isInside(path, join(SRC, 'router'))) return true;
    return isInside(path, join(SRC, 'components')) && !isInside(path, UI);
}

describe('components/ui imports', () => {
    it('finds every kind of import', () => {
        const source = `import a from './a';\nimport type { B } from "@/b";\nimport {\n    c\n} from 'c';\nimport './d.css';
export { e } from './e';\nconst f = () => import('@/f');`;
        expect(importedModules(source)).toEqual(['./a', '@/b', 'c', './d.css', './e', '@/f']);
    });

    it('refuses other component folders, the store and the router, however they are written', () => {
        const file = join(UI, 'Button.vue');
        const forbidden = ['@/components/designer/x', '../designer/x', '../JsonInspector.vue', '@/store/x', '@/router'];
        for (const module of [...forbidden, '../../store/x', 'vue-router', 'pinia'])
            expect(isForbidden(file, module), module).toBe(true);
        for (const module of ['./Modal.vue', '@/components/ui/Modal.vue', '@/utils/x', '@/composables/x', 'vue'])
            expect(isForbidden(file, module), module).toBe(false);
    });

    it('no file in components/ui imports them', () => {
        const files = sourceFiles(UI);
        expect(files.length).toBeGreaterThan(10);
        const found = files.flatMap((file) =>
            importedModules(readFileSync(file, 'utf-8'))
                .filter((module) => isForbidden(file, module))
                .map((module) => `${relative(SRC, file)}: ${module}`)
        );
        expect(found).toEqual([]);
    });
});
