import { describe, expect, it } from 'vitest';
import { stripMarkup } from './sheet-lookup';

describe('stripMarkup', () => {
    it('removes bold and italic markers but keeps snake_case words', () => {
        expect(stripMarkup('Roll **twice** and _keep_ one; my_var stays')).toBe(
            'Roll twice and keep one; my_var stays'
        );
    });
});
