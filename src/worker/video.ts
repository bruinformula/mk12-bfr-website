// Runs on Cloudflare for videos (see run_worker_first in wrangler.jsonc) and for addresses that match no file.
// Safari plays a video only if the server can send part of a file, which Cloudflare's file hosting doesn't do.

type Env = { ASSETS: { fetch(request: Request): Promise<Response> } };

/** Reads "bytes=0-99", "bytes=100-" or "bytes=-100". Null means there's no single range to honor, so send the whole file. */
const parseRange = (header: string | null, size: number) => {
  const match = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(size - Number(match[2]), 0);
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (match[1] && match[2] && Number(match[2]) < start) return null;
  return { start, end };
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const file = await env.ASSETS.fetch(request);
    const headers = new Headers(file.headers);
    if (file.status === 404) {
      // `_headers` lets browsers keep files for a year. Without this they'd keep "not found" too,
      // so a file missed during a deploy would stay missing.
      headers.set('Cache-Control', 'no-store');
      return new Response(file.body, { status: 404, headers });
    }
    if (file.status !== 200) return file;

    headers.set('Accept-Ranges', 'bytes');
    const range = request.headers.get('Range');
    const ifRange = request.headers.get('If-Range');
    // If the file changed since the browser got its first part, start over with the whole file.
    if (request.method !== 'GET' || !range || (ifRange && ifRange !== headers.get('ETag'))) {
      return new Response(file.body, { status: 200, headers });
    }

    const body = await file.arrayBuffer();
    const size = body.byteLength;
    const part = parseRange(range, size);
    if (!part) return new Response(body, { status: 200, headers });
    if (part.start >= size) {
      headers.set('Content-Range', `bytes */${size}`);
      headers.delete('Content-Length');
      return new Response(null, { status: 416, headers });
    }
    headers.set('Content-Range', `bytes ${part.start}-${part.end}/${size}`);
    headers.set('Content-Length', String(part.end - part.start + 1));
    return new Response(body.slice(part.start, part.end + 1), { status: 206, headers });
  },
};
