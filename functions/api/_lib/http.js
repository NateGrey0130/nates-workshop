// One JSON answer and one image upload check, for every group's routes.
//
// Shared code reaches no database and picks no cache policy: a caller that
// wants a Cache-Control passes it, and one that passes none sends none.

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
// An allowlist, not a blocklist: the type decides what is stored AND what a
// later GET hands a browser.
const IMAGE_TYPES = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
};

// The type alone, before the body is read: -> { contentType, ext } or
// { error, status }. For a route with a check of its own to make between the
// type and the body.
export function imageUploadType(request) {
  const contentType = (request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
  const ext = IMAGE_TYPES[contentType];
  if (!ext) {
    return { error: `Unsupported image type. Send one of: ${Object.keys(IMAGE_TYPES).join(', ')}`, status: 415 };
  }
  return { contentType, ext };
}

// One raw image body, checked: -> { bytes, contentType, ext } or
// { error, status }. The caller wraps the error in its own json(), so its
// headers stay its own. `noun` opens the 413: 'An image', 'Portrait'.
export async function readImageUpload(request, noun) {
  const type = imageUploadType(request);
  if (type.error) return type;
  const bytes = await request.arrayBuffer();
  if (!bytes.byteLength) return { error: 'Empty upload', status: 400 };
  if (bytes.byteLength > IMAGE_MAX_BYTES) {
    return { error: `${noun} must be under ${IMAGE_MAX_BYTES / 1024 / 1024}MB`, status: 413 };
  }
  return { bytes, ...type };
}
