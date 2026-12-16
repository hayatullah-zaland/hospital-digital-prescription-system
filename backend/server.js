import mongoose from 'mongoose';
import dotenv from 'dotenv';
import app from './app.js';

dotenv.config();

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    // Unique indexes له چمتو کېدو وروسته requests منو، څو لومړني retries هم خوندي وي.
    await Promise.all(Object.values(mongoose.models).map(model => model.init()));
    console.log('MongoDB connected successfully');
    app.listen(5000, () => console.log('Server running on port 5000'));
  })
  .catch((error) => console.error('MongoDB connection failed:', error.message));
