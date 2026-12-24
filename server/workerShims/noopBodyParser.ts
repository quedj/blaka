// Lightweight Worker shim for Express 4's lazy body-parser getter.
// server/apiApp.ts parses JSON and URL-encoded bodies natively via Node request streams,
// avoiding iconv-lite's legacy CJS stream loader inside Cloudflare Workers ESM bundles.
const noopMiddleware = () => (_req: any, _res: any, next: () => void) => next();

export const json = noopMiddleware;
export const urlencoded = noopMiddleware;
export const raw = noopMiddleware;
export const text = noopMiddleware;

export default {
  json,
  urlencoded,
  raw,
  text,
};
