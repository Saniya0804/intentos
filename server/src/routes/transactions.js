import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth); // everything below needs login

router.get('/', async (req, res) => {
  const { status, date } = req.query;
  const where = {};
  if (status) where.status = status;
  if (date === 'today') where.createdAt = { gte: new Date(new Date().setHours(0, 0, 0, 0)) };

  const rows = await db.transaction.findMany({ where, orderBy: { createdAt: 'desc' } });
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const t = await db.transaction.findUnique({
    where: { id: Number(req.params.id) },
    include: { events: { orderBy: { createdAt: 'asc' } } },
  });
  if (!t) return res.status(404).json({ error: 'Transaction not found' });
  res.json(t);
});

export default router;