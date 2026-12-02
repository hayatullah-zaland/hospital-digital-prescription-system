import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import prescriptionRoutes from './routes/prescriptionRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import medicalRecordRoutes from './routes/medicalRecordRoutes.js';
import ingredientRoutes from './routes/ingredientRoutes.js';
import medicineRoutes from './routes/medicineRoutes.js';
import interactionRuleRoutes from './routes/interactionRuleRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import hospitalSettingsRoutes from './routes/hospitalSettingsRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import pharmacyRoutes from './routes/pharmacyRoutes.js';
import transmissionRoutes from './routes/transmissionRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import patientPortalRoutes from './routes/patientPortalRoutes.js';
import { handleJsonErrors } from './middleware/jsonErrorHandler.js';

dotenv.config();

const app = express();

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
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', hospitalSettingsRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/pharmacies', pharmacyRoutes);
app.use('/api/prescription-transmissions', transmissionRoutes);
app.use('/api/inventory-batches', inventoryRoutes);
app.use('/api/me', patientPortalRoutes);

app.get('/', (req, res) => res.send('Server is running'));

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    // Unique indexes له چمتو کېدو وروسته requests منو، څو لومړني retries هم خوندي وي.
    await Promise.all(Object.values(mongoose.models).map(model => model.init()));
    console.log('MongoDB connected successfully');
    app.listen(5000, () => console.log('Server running on port 5000'));
  })
  .catch((error) => console.error('MongoDB connection failed:', error.message));
