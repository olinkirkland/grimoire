import cors from 'cors';
import dotenv from 'dotenv';
import express, { NextFunction, Request, RequestHandler, Response } from 'express';
import { StatusCode } from 'status-code-enum';
import { createServer } from 'http';
import logRequest from './middleware/log-request';
import { createDataEntry, createTable, getDataBySemanticId } from './database/db-helpers';

const MAX_DATA_LENGTH = 50_000;
const MAX_BODY_BYTES = '100kb';

export const origin = ['http://localhost:5173', 'https://olinkirk.land'];

// Forward rejected promises from async handlers to the error handler
function asyncHandler(fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler {
    return (req, res, next) => {
        fn(req, res).catch(next);
    };
}

async function main() {
    dotenv.config();

    // Initialize Database
    await createTable();

    // Initialize REST server
    const app = express();

    app.use(express.json({ limit: MAX_BODY_BYTES }));
    app.use(logRequest);
    app.use(
        cors({
            origin,
            credentials: true
        })
    );

    // Routes
    // Create an entry in the database with the data provided, and return the id
    app.post(
        '/',
        asyncHandler(async (req, res) => {
            const body: unknown = req.body?.body;
            if (typeof body !== 'string' || body.length === 0 || body.length > MAX_DATA_LENGTH) {
                return res.status(StatusCode.ClientErrorBadRequest).json({
                    error: `Request body must be { body: string } with 1-${MAX_DATA_LENGTH} characters`
                });
            }

            const semanticId = await createDataEntry(body);
            return res.status(StatusCode.SuccessCreated).json({ semanticId });
        })
    );

    // Retrieve the data for the given id
    app.get(
        '/:semanticId',
        asyncHandler(async (req, res) => {
            const data = await getDataBySemanticId(String(req.params.semanticId));
            if (data === null) return res.status(StatusCode.ClientErrorNotFound).json({ error: 'Not found' });
            return res.status(StatusCode.SuccessOK).json({ data });
        })
    );

    // Error handler: never leak stack traces
    app.use((err: { type?: string; status?: number }, _req: Request, res: Response, _next: NextFunction) => {
        if (err.type === 'entity.too.large') {
            return res.status(StatusCode.ClientErrorPayloadTooLarge).json({ error: 'Payload too large' });
        }
        if (err.status && err.status >= 400 && err.status < 500) {
            return res.status(StatusCode.ClientErrorBadRequest).json({ error: 'Bad request' });
        }
        console.error('Request failed:', err);
        return res.status(StatusCode.ServerErrorInternal).json({ error: 'Internal server error' });
    });

    // Initialize Server
    const server = createServer(app);

    // Start the server
    const port = process.env.PORT || 3000;
    server.listen(port, () => {
        console.log('Server running on port', port);
    });
}

main().catch((err) => {
    console.error('Failed during main loop:', err);
    process.exit(1);
});
