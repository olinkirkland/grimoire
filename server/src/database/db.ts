import dotenv from 'dotenv';
import postgres from 'postgres';

dotenv.config();

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set. Copy server/.env.example to server/.env and fill it in.');
}

const sql = postgres(databaseUrl);

export default sql;
