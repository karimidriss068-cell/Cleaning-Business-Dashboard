// MAKI Clean adapter. The original file called Anthropic directly with its own key. Here every call goes through
// callModel() so the spend caps, the kill switch and the key rules apply (CLAUDE.md, "AI spend rules").
// The exports keep the original shape (stream, json, usage, S) so council.mjs is unchanged.
import { AsyncLocalStorage } from "node:async_hooks";
import { callModel } from "@/lib/ai/call-model";

/** Who the council is running for; the route sets it around startCouncil so every call is attributed. */
export const actorContext = new AsyncLocalStorage();
const actor = () => {
  const id = actorContext.getStore()?.userId;
  if (!id) throw new Error("A council can only run for a signed-in owner or admin.");
  return { type: "user", id };
};

// Running token tally for the whole app, shown in the UI.
export const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, calls: 0 };
function addUsage(u) {
  usage.input += u.inputTokens || 0;
  usage.output += u.outputTokens || 0;
  usage.cacheRead += u.cachedInputTokens || 0;
  usage.cacheWrite += u.cacheWriteTokens || 0;
  usage.calls += 1;
}

const ask = async ({ model, system, messages, maxTokens }) => {
  const r = await callModel({ feature: "board", actor: actor(), model, system, messages, maxTokens, cacheSystem: Boolean(system) });
  addUsage(r.usage);
  return r;
};

/** One answer. callModel returns the whole text, so onText gets it in one piece instead of word by word. */
export async function stream({ model, system, messages, maxTokens = 2000, onText = () => {} }) {
  const r = await ask({ model, system, messages, maxTokens });
  onText(r.text);
  return r.text;
}

/** One call with structured JSON output matching `schema`: the schema goes in the prompt and the reply is parsed. */
export async function json({ model, system, prompt, schema, maxTokens = 4000 }) {
  const instruction = `${prompt}\n\nReply with one JSON object only, no prose and no code fence, matching this JSON schema exactly:\n${JSON.stringify(schema)}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await ask({ model, system, messages: [{ role: "user", content: instruction }], maxTokens });
    if (r.stopReason === "max_tokens") throw new Error("Chair output hit max_tokens");
    const m = r.text.match(/\{[\s\S]*\}/);
    try { return JSON.parse(m ? m[0] : r.text); } catch { /* ask once more */ }
  }
  throw new Error("The Chair's answer could not be read");
}

// JSON schema helpers
export const S = {
  str: { type: "string" },
  num: { type: "number" },
  int: { type: "integer" },
  bool: { type: "boolean" },
  arr: (items) => ({ type: "array", items }),
  obj: (props) => ({ type: "object", properties: props, required: Object.keys(props), additionalProperties: false }),
  enum: (...v) => ({ type: "string", enum: v }),
};
