import { NextFunction, Request, Response } from 'express';

// Log Request middleware
export default function logRequest(req: Request, _res: Response, next: NextFunction) {
    console.log('Request', {
        method: req.method,
        url: req.url
    });

    next();
}
