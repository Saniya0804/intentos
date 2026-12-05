import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import { registry } from './registry.js';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const MAX_STEPS = 5;

export async function planGoal(goal) {
  const menu = Object.entries(registry)
    .map(([name, a]) => `- ${name}: ${a.description}`)
    .join('\n');

  const system = `You are the planning engine of a payments admin app.
Convert the user's goal into a short workflow using ONLY these actions:
${menu}

Reply with JSON only, in exactly one of these two shapes:
{"steps":[{"action":"actionName","params":{}}]}
{"clarification":"one short question for the user"}

Rules:
- Use at most ${MAX_STEPS} steps, in the order they should run.
- If a required value is missing (for example a transaction id), return a clarification. Never guess ids.
- If the goal is unrelated to payments or these actions, return a clarification that says what you can help with.
- To explain why a payment failed: openTransaction first, then getFailureReason.
- To export: first searchTransactions with the same filters, then exportTransactions.
- Today's date is ${new Date().toDateString()}.

Examples:
Goal: "show failed payments from today"
{"steps":[{"action":"searchTransactions","params":{"status":"FAILED","date":"today"}}]}
Goal: "why did payment 12 fail"
{"steps":[{"action":"openTransaction","params":{"id":12}},{"action":"getFailureReason","params":{"id":12}}]}
Goal: "refund it"
{"clarification":"Which transaction would you like to refund? Please give me its id."}`;

  // Try twice: free-tier AI calls sometimes fail once and work on the second try
  let res;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      res = await ai.models.generateContent({
        model: MODEL,
        contents: goal,
        config: { systemInstruction: system, responseMimeType: 'application/json', temperature: 0 },
      });
      break;
    } catch (e) {
      if (attempt === 2) throw e;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }

  const text = (res.text || '').replace(/```json|```/g, '').trim();
  let plan;
  try {
    plan = JSON.parse(text);
  } catch {
    throw new Error('Planner returned invalid JSON');
  }

  // Never trust model output: validate it
  if (typeof plan.clarification === 'string' && plan.clarification.trim()) {
    return { clarification: plan.clarification.trim() };
  }
  if (!Array.isArray(plan.steps) || plan.steps.length === 0) throw new Error('Planner returned no steps');
  if (plan.steps.length > MAX_STEPS) throw new Error('Plan has too many steps');

  const steps = plan.steps.map((s) => {
    if (!registry[s.action]) throw new Error(`Planner used an unknown action: ${s.action}`);
    return { action: s.action, params: typeof s.params === 'object' && s.params ? s.params : {} };
  });
  return { steps };
}