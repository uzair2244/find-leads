import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { connectDB } from './config/db';
import { errorHandler } from './middleware/error';
import authRoutes from './routes/auth';
import leadsRoutes from './routes/leads';
import searchCacheRoutes from './routes/searchCache';
import overpassRoutes from './routes/overpass';
import zoneRoutes from './routes/zones';
import emailRoutes from './routes/email';

const app = express();

// Middleware
app.use(helmet());
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/search-cache', searchCacheRoutes);
app.use('/api/overpass', overpassRoutes);
app.use('/api/zones', zoneRoutes);
app.use('/api/email', emailRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use(errorHandler);

// Start server
const start = async () => {
  await connectDB();
  app.listen(env.PORT, () => {
    console.log(`Server running on http://localhost:${env.PORT}`);
  });
};

start();
