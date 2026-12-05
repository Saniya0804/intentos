import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  // Admins see everyone's actions, support agents only see their own
  const where = req.user.role === 'ADMIN' ? {} : { userId: req.user.id };

  const rows = await db.auditLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  // AuditLog stores only userId, so look up emails to show who did what
  const users = await db.user.findMany({ select: { id: true, email: true } });
  const emailById = Object.fromEntries(users.map((u) => [u.id, u.email]));

  res.json(rows.map((r) => ({ ...r, userEmail: emailById[r.userId] || `user #${r.userId}` })));
});

export default router;