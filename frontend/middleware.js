// Vercel Routing Middleware: /admin needs a valid session. Without one the visitor goes to /admin-login.
// /admin/brand.css stays public because the sign-in page uses it (it holds no data).
import { currentUser } from './api/_lib/session.js';

export const config = { matcher: ['/admin', '/admin/', '/admin/((?!brand\\.css$).*)'] };

export default async function middleware(request) {
  const env = { SESSION_SECRET: process.env.SESSION_SECRET, ADMIN_EMAILS: process.env.ADMIN_EMAILS };
  let user = null;
  try { user = await currentUser(request.headers.get('cookie'), env); } catch { user = null; }
  if (user) return; // continue to the page
  return Response.redirect(new URL('/admin-login', request.url), 302);
}
