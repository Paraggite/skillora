import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import authRoutes from './routes/auth.routes.js';
import postRoutes from './routes/post.routes.js';
import companyRoutes from './routes/company.routes.js';
import assessmentRoutes from './routes/assessment.routes.js';
import searchRoutes from './routes/search.routes.js'; // NEW

const app = express();

const allowedOrigins = new Set(
  [
    process.env.CLIENT_URL,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
  ].filter(Boolean)
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) =>
  res.json({ status: 'ok', service: 'Skillora API' })
);

app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/assessment', assessmentRoutes);
app.use('/api/search', searchRoutes); // NEW

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

export default app;