import http from 'http';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';

import { connectDB } from './config/db.js';
import { seedDatabaseIfEmpty } from './utils/seedDatabase.js';
import customerAuthRoutes from './routes/customerAuthRoutes.js';
import customerPortalRoutes from './routes/customerPortalRoutes.js';
import crmRoutes from './routes/crmRoutes.js';

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5001;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const io = new SocketIOServer(server, {
  cors: {
    origin: [CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

app.set('io', io);

io.on('connection', (socket) => {
  socket.on('disconnect', () => {});
});

// Security & Middleware
app.use(helmet());
app.use(
  cors({
    origin: [CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

const apiLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX) || 500,
});
app.use('/api', apiLimiter);

// Health Check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'nexora-crm-server' });
});

// Customer Portal Auth & Protected Routes
app.use('/api/customer/auth', customerAuthRoutes);
app.use('/api/customer', customerPortalRoutes);

// Internal Staff Auth & Synced CRM Routes
app.use('/api', crmRoutes);

// 404 & Error Handlers
app.use((_req, res) => {
  res.status(404).json({ message: 'API endpoint not found.' });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error.',
  });
});

async function startServer() {
  try {
    await connectDB();
    server.keepAliveTimeout = 65000;
    server.headersTimeout = 66000;
    server.requestTimeout = 120000;
    server.listen(PORT, () => {
      console.log(`NEXORA CRM server running on port ${PORT}`);
      // Seed asynchronously after port binds so client requests never hit ECONNREFUSED during boot
      seedDatabaseIfEmpty().catch((err) => {
        console.error('Database seed warning:', err.message);
      });
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

startServer();
