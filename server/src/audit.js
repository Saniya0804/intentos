import { db } from './db.js';

export function audit(req, { runId, goal, action, params, status, message }) {
  return db.auditLog.create({
    data: { runId, userId: req.user.id, goal, action, params: params ?? {}, status, message },
  });
}