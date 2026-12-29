// Shared API helpers for all workshop apps

// The model to send when a caller has no reason to pick another. The server's
// copy is DEFAULT_MODEL in functions/api/_lib/claude-client.js, which browser
// code cannot import; smoke fails when the two disagree.
const CLAUDE_DEFAULT_MODEL = 'claude-sonnet-5-5';

// A reply that ended for one of these reasons is a 200 but not a finished
// answer. The server's copy, and why each is here, is STOP_FAILURES in
// functions/api/_lib/claude-client.js; smoke fails when the two disagree.
const CLAUDE_STOP_FAILURES = {
  max_tokens: 'Claude\'s reply was cut off at its length limit before it finished. Try again, or ask for less at once.',
  model_context_window_exceeded: 'Claude\'s reply was cut off because the request and the reply together were too long. Try again with less text.',
  server_timeout: 'Claude ran out of time before its reply was finished. Try again.',
  refusal: 'Claude declined to answer this request. Try wording it differently.',
  schema_enforcement_failed: 'Claude\'s reply did not come back in the form that was asked for. Try again.',
  pause_turn: 'Claude paused before its reply was finished. Try again.',
  tool_use: 'Claude asked for a tool instead of answering. Try again.',
};

// Calls the server-side Claude proxy (functions/api/claude.js).
// payload: { model, max_tokens, system, messages, output_config } only; any other key is a 400.
// Throws an Error whose message can be shown to a person: on an HTTP error, and
// on a reply that was cut off or refused, when `stopReason` says which.
async function claudeRequest(payload) {
  const res = await fetch('/api/claude', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = err.error?.message || (typeof err.error === 'string' ? err.error : '') || `API error ${res.status}`;
    throw new Error(msg);
  }
  const data = await res.json();
  if (Object.hasOwn(CLAUDE_STOP_FAILURES, data?.stop_reason)) {
    throw Object.assign(new Error(CLAUDE_STOP_FAILURES[data.stop_reason]), { stopReason: data.stop_reason });
  }
  return data;
}
