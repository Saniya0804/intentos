import { db } from './db.js';

const STATUSES = ['SUCCESS', 'FAILED', 'PENDING', 'REFUNDED'];

// ---------- helpers ----------
function buildWhere({ status, date } = {}) {
  const where = {};
  if (status) {
    if (!STATUSES.includes(status)) throw new Error(`Invalid status "${status}"`);
    where.status = status;
  }
  if (date === 'today') {
    where.createdAt = { gte: new Date(new Date().setHours(0, 0, 0, 0)) };
  }
  return where;
}

function toId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new Error('A valid transaction id is required');
  return id;
}

async function getOrFail(id) {
  const t = await db.transaction.findUnique({
    where: { id },
    include: { events: { orderBy: { createdAt: 'asc' } } },
  });
  if (!t) throw new Error(`Transaction #${id} not found`);
  return t;
}

// ---------- the menu of allowed actions ----------
export const registry = {
  searchTransactions: {
    description: 'Filter the transactions list. params: status (FAILED | SUCCESS | PENDING | REFUNDED, optional), date ("today" or omit for all dates)',
    permission: 'txn:read',
    async execute({ status, date }) {
      const count = await db.transaction.count({ where: buildWhere({ status, date }) });
      return { count, status: status || '', date: date || '' };
    },
    verify: (r) => Number.isInteger(r.count),
    summary: (r) => `Applied filters, ${r.count} transaction(s) match`,
    ui: (p) => ({ type: 'SET_FILTERS', filters: { status: p.status || '', date: p.date || '' } }),
  },

  openTransaction: {
    description: 'Open the detail page of one transaction. params: id (number)',
    permission: 'txn:read',
    async execute({ id }) {
      return getOrFail(toId(id));
    },
    verify: (r) => !!r.id,
    summary: (r) => `Opened transaction #${r.id}`,
    ui: (p) => ({ type: 'NAVIGATE', to: `/transactions/${Number(p.id)}` }),
  },

  getFailureReason: {
    description: 'Find the root cause of why a payment failed. params: id (number)',
    permission: 'txn:read',
    async execute({ id }) {
      const t = await getOrFail(toId(id));
      if (t.status !== 'FAILED') throw new Error(`Transaction #${t.id} did not fail (status: ${t.status})`);
      return { id: t.id, reason: t.failureReason, events: t.events };
    },
    verify: (r) => !!r.reason,
    summary: (r) => `Root cause for #${r.id}: ${r.reason}`,
    ui: () => ({ type: 'NONE' }),
  },

  exportTransactions: {
    description: 'Export transactions to a CSV file. params: status (optional), date ("today" or omit)',
    permission: 'txn:export',
    async execute({ status, date }) {
      const rows = await db.transaction.findMany({ where: buildWhere({ status, date }), orderBy: { createdAt: 'desc' } });
      if (rows.length === 0) throw new Error('No transactions match, so there is nothing to export');
      const lines = rows.map((t) =>
        [t.id, `"${t.customerName}"`, t.amount, t.status, `"${t.failureReason ?? ''}"`, t.createdAt.toISOString()].join(',')
      );
      const csv = ['id,customer,amount,status,failureReason,createdAt', ...lines].join('\n');
      return { csv, count: rows.length };
    },
    verify: (r) => r.csv.split('\n').length - 1 === r.count,
    summary: (r) => `Exported ${r.count} transaction(s) to CSV`,
    ui: () => ({ type: 'DOWNLOAD_CSV' }),
  },

  refundTransaction: {
    description: 'Refund a successful payment. params: id (number)',
    permission: 'txn:refund',
    async execute({ id }) {
      const t = await getOrFail(toId(id));
      if (t.status !== 'SUCCESS') {
        throw new Error(`Only successful payments can be refunded (#${t.id} is ${t.status})`);
      }
      return db.transaction.update({
        where: { id: t.id },
        data: { status: 'REFUNDED', events: { create: { message: 'Refund issued' } } },
      });
    },
    verify: (r) => r.status === 'REFUNDED',
    summary: (r) => `Refunded transaction #${r.id}`,
    ui: (p) => ({ type: 'NAVIGATE', to: `/transactions/${Number(p.id)}` }),
  },
    openAuditLog: {
    description: 'Open the audit log page showing the history of actions taken. params: none',
    permission: 'txn:read',
    async execute() {
      return { ok: true };
    },
    verify: (r) => r.ok === true,
    summary: () => 'Opened the audit log',
    ui: () => ({ type: 'NAVIGATE', to: '/audit' }),
  },
};