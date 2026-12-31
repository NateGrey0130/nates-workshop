// Shared API helpers for all workshop apps

// The model to send when a caller has no reason to pick another. The server's
// copy is DEFAULT_MODEL in functions/api/_lib/claude-client.js, which browser
// code cannot import; smoke fails when the two disagree.
const CLAUDE_DEFAULT_MODEL = 'claude-sonnet-5-6';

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

function claudePost(payload) {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  };
}

// The sentence for an HTTP error. `error` is a string when the proxy refused
// the call, and Anthropic's own error object when Anthropic did.
function claudeHttpError(body, status) {
  return new Error(body?.error?.message || (typeof body?.error === 'string' ? body.error : '') || `API error ${status}`);
}

function finishedClaudeReply(data) {
  if (Object.hasOwn(CLAUDE_STOP_FAILURES, data?.stop_reason)) {
    throw Object.assign(new Error(CLAUDE_STOP_FAILURES[data.stop_reason]), { stopReason: data.stop_reason });
  }
  return data;
}

// Calls the server-side Claude proxy (functions/api/claude.js).
// payload: { model, max_tokens, system, messages, output_config } only; any other key is a 400,
// and so is a model other than CLAUDE_DEFAULT_MODEL or a message that is not text.
// Throws an Error whose message can be shown to a person: on an HTTP error, and
// on a reply that was cut off or refused, when `stopReason` says which.
// The request is fetchJson's, so a page loads /shared/js/fetch-json.js before
// this file.
async function claudeRequest(payload) {
  let data;
  try {
    data = await fetchJson('/api/claude', claudePost(payload));
  } catch (err) {
    // No status: a page in place of data, or a connection that failed.
    if (err.status === undefined) throw err;
    throw claudeHttpError(err.detail, err.status);
  }
  // fetchJson answers {} for JSON it cannot parse. That is not a reply.
  if (!data.content) throw new Error('Claude\'s reply could not be read. Try again.');
  return finishedClaudeReply(data);
}

// claudeRequest for an answer that may take longer than one buffered call is
// allowed: the same payload, the same message back, the same throws. The answer
// is streamed to here and handed over whole. One that stops part-way throws,
// and is never returned as half a message.
// Its own fetch, because fetchJson hands over a parsed body and never a stream.
// Events: https://platform.claude.com/docs/en/build-with-claude/streaming#event-types
async function claudeRequestStream(payload) {
  const res = await fetch('/api/claude', claudePost({ ...payload, stream: true }));
  if (!res.ok) throw claudeHttpError(await res.json().catch(() => ({})), res.status);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let message = null;
  let complete = false;
  let failed = null;
  const take = (event) => {
    const block = message?.content[event.index];
    if (event.type === 'message_start') message = { ...event.message, content: [] };
    else if (event.type === 'content_block_start') message.content[event.index] = { ...event.content_block };
    else if (event.type === 'content_block_delta') {
      const { type, text, thinking, signature } = event.delta;
      if (type === 'text_delta') block.text += text;
      else if (type === 'thinking_delta') block.thinking += thinking;
      else if (type === 'signature_delta') block.signature = signature;
    } else if (event.type === 'message_delta') {
      Object.assign(message, event.delta, { usage: { ...message.usage, ...event.usage } });
    } else if (event.type === 'message_stop') complete = true;
    else if (event.type === 'error') failed = event.error?.message || 'Claude stopped before its reply was finished. Try again.';
  };
  let rest = '';
  try {
    while (!complete && !failed) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = (rest + decoder.decode(value, { stream: true })).split('\n');
      rest = lines.pop();
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        let event = null;
        try { event = JSON.parse(line.slice(5)); } catch { continue; /* cut in half by a break; an error follows */ }
        take(event);
      }
    }
    // The last bytes, so the server sees the stream read to its end.
    while (complete && !(await reader.read()).done);
  } catch { /* a connection that failed; `complete` says whether it matters */ }
  if (failed) throw new Error(failed);
  if (!complete) throw new Error('The connection to Claude failed before a whole reply arrived. Try again.');
  return finishedClaudeReply(message);
}
