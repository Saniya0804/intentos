import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import txnRoutes from './routes/transactions.js';
import intentRoutes from './routes/intent.js';
import auditRoutes from './routes/audit.js';
// ...

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/intent', intentRoutes);
app.use('/api/audit', auditRoutes);

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/transactions', txnRoutes);
// ---- Serve the built React app (production) ----
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '../../client/dist');

app.use(express.static(distDir));
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) return next();   // unknown API paths stay API errors
  res.sendFile(path.join(distDir, 'index.html'));   // everything else is the React app
});
app.listen(process.env.PORT || 5000, () => console.log('Server running'));