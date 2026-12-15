A simple shorterner service built with Node.js and Express.
It saves whatever data is sent to it and serves it back when requested.
A unique ID is generated for each saved item, which is used to retrieve it later.

## Local setup

Copy `.env.example` to `.env` (it points at the Docker Postgres defined in the root `docker-compose.yml`), then run `npm run dev` from the repo root. That starts the database (if Docker is available), the client and this server. The table is created automatically on start.
