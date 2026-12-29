import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import authRoutes from './routes/authRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import prescriptionRoutes from './routes/prescriptionRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import medicalRecordRoutes from './routes/medicalRecordRoutes.js';
import ingredientRoutes from './routes/ingredientRoutes.js';
import medicineRoutes from './routes/medicineRoutes.js';
import interactionRuleRoutes from './routes/interactionRuleRoutes.js';
import ddinterRoutes from './routes/ddinterRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import hospitalSettingsRoutes from './routes/hospitalSettingsRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import pharmacyRoutes from './routes/pharmacyRoutes.js';
import transmissionRoutes from './routes/transmissionRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import patientPortalRoutes from './routes/patientPortalRoutes.js';
import chatbotRoutes from './routes/chatbotRoutes.js';
import { handleJsonErrors } from './middleware/jsonErrorHandler.js';
import { serveFrontend } from './config/frontendHosting.js';


const app = express();
app.disable('x-powered-by');

if (process.env.NODE_ENV === 'production') {
  // Render ته یوازې یو proxy باور ورکوو؛ Login هڅې محدودوو.
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use('/api/auth/signin', rateLimit({
    windowMs: 15 * 60 * 1000, limit: 20,
    standardHeaders: 'draft-8', legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again later.' },
  }));
}

app.get('/healthz', (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.set('Cache-Control', 'no-store');
  res.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'unavailable' });
});

// کوچني انځورونه په همدې JSON کې ساتو؛ نورې لارې پخوانی حد لري.
app.use('/api/auth', express.json({ limit: '160kb' }));
app.use('/api/doctors', express.json({ limit: '160kb' }));
app.use('/api/settings', express.json({ limit: '160kb' }));
app.use(express.json());
app.use(handleJsonErrors);
app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/prescriptions', prescriptionRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/medical-records', medicalRecordRoutes);
app.use('/api/ingredients', ingredientRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/interaction-rules', interactionRuleRoutes);
app.use('/api/interaction-reference', ddinterRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', hospitalSettingsRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/pharmacies', pharmacyRoutes);
app.use('/api/prescription-transmissions', transmissionRoutes);
app.use('/api/inventory-batches', inventoryRoutes);
app.use('/api/me', patientPortalRoutes);
app.use('/api/chatbot', chatbotRoutes);

if (process.env.NODE_ENV === 'production') serveFrontend(app);
else app.get('/', (req, res) => res.send('Server is running'));

export default app;
