import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import authRoutes from './routes/auth.routes';
import studentRoutes from './routes/student.routes';
import companyRoutes from './routes/company.routes';
import driveRoutes from './routes/drive.routes';
import applicationRoutes from './routes/application.routes';
import interviewRoutes from './routes/interview.routes';
import announcementRoutes from './routes/announcement.routes';
import reportRoutes from './routes/report.routes';

export const app = express();

const allowedOrigins = Array.from(
  new Set([
    'http://localhost:4200',
    'https://campusconnect.vedaangsharma.in',
    ...(process.env.FRONTEND_URL
      ? process.env.FRONTEND_URL.split(',').map(o => o.trim()).filter(Boolean)
      : [])
  ])
);

// Middlewares
app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use(express.json());
app.use(morgan('dev'));

// API Routes mounted under /api/v1
const API_PREFIX = '/api/v1';

app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/students`, studentRoutes);
app.use(`${API_PREFIX}/companies`, companyRoutes);
app.use(`${API_PREFIX}/drives`, driveRoutes);
app.use(`${API_PREFIX}/applications`, applicationRoutes);
app.use(`${API_PREFIX}/interviews`, interviewRoutes);
app.use(`${API_PREFIX}`, announcementRoutes);
app.use(`${API_PREFIX}`, reportRoutes);

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({
    status: 'healthy',
    service: 'CampusConnect Backend API',
    timestamp: new Date().toISOString()
  });
});

// Central error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Global Error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

export default app;
