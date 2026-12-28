// "Improve my prompt": rewrites a rough request into a clear one. Staff only (guarded by the caller).
const PH_SYS = {
  design: "You improve a rough request from a small South African business team member. The request is for either a picture or a piece of writing: keep it the same kind of request.",
  edit: "You improve a rough instruction for editing a newsletter page."
};
async function phImprove(env, body) {
  const q = String(body.prompt || "").trim().slice(0, 1500);
  if (!q) throw new HttpError(400, "Type a rough idea first.");
  const r = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
    messages: [
      { role: "system", content: (PH_SYS[body.kind] || PH_SYS.design) + " Rewrite it in plain English as one clear instruction of at most 60 words, adding helpful detail on style, tone and length only. Never invent names, prices, dates, contact details or claims. Do not answer the request. Reply with only the improved instruction." },
      { role: "user", content: q }
    ],
    max_tokens: 250
  });
  const text = String((r && r.response) || "").trim().replace(/^["“]+|["”]+$/g, "").slice(0, 600);
  if (!text) throw new HttpError(502, "The AI could not improve that. Your words are unchanged.");
  return { text };
}
