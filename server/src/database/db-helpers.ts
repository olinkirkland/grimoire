import { generateSemanticId } from '../utils/semantic-id-util';
import sql from './db';

const UNIQUE_VIOLATION = '23505';
const MAX_INSERT_ATTEMPTS = 10;

export async function createTable(): Promise<void> {
    await sql`
        CREATE TABLE IF NOT EXISTS grimoire (
            id SERIAL PRIMARY KEY,
            semantic_id TEXT UNIQUE,
            data TEXT NOT NULL
        );
    `;
}

export async function getDataBySemanticId(semanticId: string): Promise<string | null> {
    const result = await sql`
        SELECT data FROM grimoire WHERE semantic_id = ${semanticId};
    `;

    return result[0]?.data ?? null;
}

// Inserts the data under a fresh semantic ID, retrying on a unique-key collision
export async function createDataEntry(data: string): Promise<string> {
    for (let attempt = 0; attempt < MAX_INSERT_ATTEMPTS; attempt++) {
        const semanticId = generateSemanticId();
        try {
            const result = await sql`
                INSERT INTO grimoire (semantic_id, data) VALUES (${semanticId}, ${data}) RETURNING semantic_id;
            `;
            return result[0].semantic_id as string;
        } catch (error) {
            if ((error as { code?: string }).code === UNIQUE_VIOLATION) continue;
            throw error;
        }
    }

    throw new Error('Could not generate a unique semantic ID');
}
