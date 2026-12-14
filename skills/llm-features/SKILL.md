---
name: llm-features
description: "Rules for features built on a language model: the safety floor, facts from code, output guardrails, prompts, caching, live evals. Use when adding or changing an LLM feature."
---

# LLM features

- **Separate tone from the safety floor.** "No hedging" removes boilerplate disclaimers, never the
  domain's own warnings. Carry the disclaimer in the interface (consent checkbox, footer, intro)
  so answers can drop it.
- **The model never generates critical facts** (doses, prices, URLs). Tools return flags or
  structured data, the app renders them from the database, the model narrates around them.
- **Guardrail the output per sentence:** hold each sentence and drop any with a forbidden shape
  (number with a unit, URL, hedge); allowlist what is legitimately on screen (product sizes trip a
  dose pattern). Streaming then retracting is worse than never sending. Keep a safety line and a
  hedge in different sentences, or the guardrail drops both.
- Emergencies get a fixed line from code, exempt from tone rules.
- Out of scope → decline and hand off to a human. No silent web fallback.
- Small corpus: inject whole approved documents, never chunks (a chunked dosing table is how you
  ship a 4× overdose). Deterministic resolver, no vector search.
- **Let the model see what it already showed** (a one-line replay note in history), or it repeats
  itself.
- Quote the bad answer in the prompt as the counter-example ("do not narrate the card on screen").
- Handle refusals; check the stop reason before reading the content.
- Prompt caching: keep the prefix byte-stable; verify with the cache-read token count.
- A live eval battery through the real engine (including the must-refuse cases), opt-in, rerun on
  every prompt or tool change.
- PDF text layers lie: render pages to images and let the model read them.
- Read generated summaries before they ship: six described the document ("this guide covers…")
  instead of its subject.
- Rate limit every model-backed endpoint per user.
