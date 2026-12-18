# Sehmbi Dental Hygiene

Static clinic site with a patient review form, a password protected admin desk, and booking hours that the clinic can edit.

## Local check

```bash
npm install
npm test
npm run dev
```

Open `http://127.0.0.1:4173`. Booking still texts the clinic. Nothing about a visit is stored until a patient submits a review.

## Vercel environment

Set these in the project settings before the preview goes live:

- `BLOB_READ_WRITE_TOKEN`: private Vercel Blob store token
- `ADMIN_PASSWORD`: required. Sign in is refused with HTTP 503 until this is set
- `ADMIN_USERNAME`: optional. When unset, the username is `admin`
- `ADMIN_SESSION_SECRET`: optional, recommended. Signs the admin cookie. When unset, a key is derived from `ADMIN_PASSWORD`

Do not commit real values. Copy `.env.example` to `.env` only on your own machine.

On Vercel the admin cookie is `HttpOnly`, `Secure`, `SameSite=Lax`, and expires after 7 days. Reviews stay hidden until they are approved in `/admin`.
