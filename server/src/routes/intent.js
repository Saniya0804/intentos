import { Router } from 'express';
import { randomUUID } from 'crypto';
import { requireAuth } from '../middleware/auth.js';
import { registry } from '../registry.js';
import { planGoal } from '../planner.js';
import { can } from '../permissions.js';
import { audit } from '../audit.js';

const router = Router();
router.use(requireAuth);

// 1) Turn a goal into a plan (does NOT execute anything)
router.post('/plan', async (req, res) => {
  const goal = String(req.body.goal || '').trim();
  if (!goal) return res.status(400).json({ error: 'Please type a goal' });
  if (goal.length > 300) return res.status(400).json({ error: 'Goal is too long (max 300 characters)' });

  const runId = randomUUID();
  try {
    const plan = await planGoal(goal);

    if (plan.clarification) {
      await audit(req, { runId, goal, action: 'clarify', params: {}, status: 'CLARIFY', message: plan.clarification });
      return res.json({ runId, clarification: plan.clarification });
    }

    const steps = plan.steps.map((s) => ({
      ...s,
      allowed: can(req.user.role, registry[s.action].permission),
    }));
    res.json({ runId, steps });
  } catch (e) {
    console.error('Planner error:', e.message);
    await audit(req, { runId, goal, action: 'plan', params: {}, status: 'FAILED', message: e.message });

    const limited = /429|quota|rate/i.test(e.message);
    res.status(limited ? 429 : 502).json({
      error: limited
        ? 'The AI service is busy. Please wait a few seconds and try again.'
        : 'Could not understand that request. Try rephrasing it.',
    });
  }
});

// 2) Run ONE step of a plan
router.post('/step', async (req, res) => {
  const { runId, goal, action, params } = req.body;
  if (typeof runId !== 'string' || typeof goal !== 'string') {
    return res.status(400).json({ status: 'FAILED', message: 'Missing runId or goal' });
  }
  const def = registry[action];
  if (!def) return res.status(400).json({ status: 'FAILED', message: `Unknown action: ${action}` });

  const p = params && typeof params === 'object' ? params : {};

  // Real security check: always done on the server
  if (!can(req.user.role, def.permission)) {
    const message = `Your role (${req.user.role}) is not allowed to perform "${action}"`;
    await audit(req, { runId, goal, action, params: p, status: 'DENIED', message });
    return res.json({ status: 'DENIED', message });
  }

  try {
    const result = await def.execute(p, req.user);
    if (!def.verify(result)) throw new Error('Verification failed: the action ran but the result looks wrong');
    const message = def.summary(result);
    await audit(req, { runId, goal, action, params: p, status: 'SUCCESS', message });
    res.json({ status: 'SUCCESS', message, result, ui: def.ui(p) });
  } catch (e) {
    await audit(req, { runId, goal, action, params: p, status: 'FAILED', message: e.message });
    res.json({ status: 'FAILED', message: e.message });
  }
});

export default router;