import bcrypt from 'bcryptjs';
import { db } from '../src/db.js';

const names = ['Aarav Mehta', 'Diya Sharma', 'Rohan Gupta', 'Ananya Singh', 'Kabir Verma', 'Isha Nair', 'Vihaan Rao', 'Meera Iyer'];

const failures = [
  { reason: 'Insufficient funds', events: ['Payment initiated', 'Bank declined: insufficient funds', 'Retry failed'] },
  { reason: 'Card expired', events: ['Payment initiated', 'Card validation failed: card expired'] },
  { reason: 'Bank timeout', events: ['Payment initiated', 'Bank gateway did not respond', 'Request timed out after 30s'] },
  { reason: 'Suspected fraud', events: ['Payment initiated', 'Risk engine flagged transaction', 'Payment blocked'] },
];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

async function main() {
  // Clear old data (children first, because of foreign keys)
  await db.auditLog.deleteMany();
  await db.transactionEvent.deleteMany();
  await db.transaction.deleteMany();
  await db.user.deleteMany();
// Reset ID counters so IDs start from 1 again
  await db.$executeRawUnsafe('ALTER TABLE `AuditLog` AUTO_INCREMENT = 1');
  await db.$executeRawUnsafe('ALTER TABLE `TransactionEvent` AUTO_INCREMENT = 1');
  await db.$executeRawUnsafe('ALTER TABLE `Transaction` AUTO_INCREMENT = 1');
  await db.$executeRawUnsafe('ALTER TABLE `User` AUTO_INCREMENT = 1');
  const hash = await bcrypt.hash('password123', 10);
  await db.user.createMany({
    data: [
      { email: 'admin@demo.com', password: hash, role: 'ADMIN' },
      { email: 'support@demo.com', password: hash, role: 'SUPPORT' },
    ],
  });

  const now = Date.now();
  const startOfToday = new Date().setHours(0, 0, 0, 0);

  for (let i = 0; i < 40; i++) {
    let status, createdAt;

    if (i < 12) {
      // 12 transactions dated TODAY, half of them failed
      status = i % 2 === 0 ? 'FAILED' : 'SUCCESS';
      createdAt = new Date(startOfToday + Math.random() * (now - startOfToday));
    } else {
      const roll = Math.random();
      status = roll < 0.3 ? 'FAILED' : roll < 0.75 ? 'SUCCESS' : roll < 0.9 ? 'PENDING' : 'REFUNDED';
      createdAt = new Date(now - (1 + Math.random() * 13) * 24 * 3600 * 1000); // 1-14 days ago
    }

    let failureReason = null;
    let events = ['Payment initiated', 'Payment captured'];

    if (status === 'FAILED') {
      const f = pick(failures);
      failureReason = f.reason;
      events = f.events;
    } else if (status === 'PENDING') {
      events = ['Payment initiated', 'Awaiting bank confirmation'];
    } else if (status === 'REFUNDED') {
      events = ['Payment initiated', 'Payment captured', 'Refund issued'];
    }

    await db.transaction.create({
      data: {
        customerName: pick(names),
        amount: Math.round((500 + Math.random() * 9500) * 100) / 100,
        status,
        failureReason,
        createdAt,
        events: {
  create: events.map((message, idx) => ({
    message,
    createdAt: new Date(createdAt.getTime() + idx * 45 * 1000), // 45 seconds apart
  })),
},
      },
    });
  }

  console.log('Seeded: 2 users and 40 transactions');
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });