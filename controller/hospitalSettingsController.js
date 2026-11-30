import mongoose from 'mongoose';
import HospitalSettings, { defaultHospitalSettings } from '../models/HospitalSettings.js';

function settingsView(settings) {
  return {
    hospitalName: settings.hospitalName, address: settings.address, phone: settings.phone,
    email: settings.email, timeZone: settings.timeZone, version: settings.version,
    updatedAt: settings.updatedAt || null,
  };
}

export async function getHospitalSettings(req, res) {
  try {
    const settings = await HospitalSettings.findById('hospital').lean();
    // تر لومړي سمون مخکې هم ثابت default معلومات لوستل کېدای شي؛ GET نه لیکي.
    res.json({ settings: settingsView(settings || defaultHospitalSettings) });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load hospital settings. Please try again' });
  }
}

export async function updateHospitalSettings(req, res) {
  try {
    const stored = await HospitalSettings.findById('hospital').lean();
    const current = stored || defaultHospitalSettings;
    if (current.version !== req.body.version) return res.status(409).json({ message: 'Settings changed. Reload the current version' });
    const next = { hospitalName: current.hospitalName, address: current.address, phone: current.phone, email: current.email };
    if (req.body.hospitalName !== undefined) next.hospitalName = req.body.hospitalName.trim();
    if (req.body.address !== undefined) next.address = req.body.address.trim();
    if (req.body.phone !== undefined) next.phone = req.body.phone.trim();
    if (req.body.email !== undefined) next.email = req.body.email.trim();
    const changes = [];
    for (const field of ['hospitalName', 'address', 'phone', 'email']) {
      if (current[field] !== next[field]) changes.push({ field, before: current[field], after: next[field] });
    }
    if (changes.length === 0) return res.status(400).json({ message: 'Send an actual settings change' });
    const event = {
      _id: new mongoose.Types.ObjectId(), actor: req.user._id, action: 'hospital_settings_updated',
      targetType: 'hospital_settings', targetId: 'hospital', at: new Date(), reason: req.body.reason.trim(),
      previousVersion: current.version, version: current.version + 1, changes,
    };
    // version شرط او history push یو atomic عملیات دي؛ جلا audit لیکنه نه غواړي.
    const settings = await HospitalSettings.findOneAndUpdate(
      { _id: 'hospital', version: current.version },
      { $set: { hospitalName: next.hospitalName, address: next.address, phone: next.phone, email: next.email, updatedBy: req.user._id }, $inc: { version: 1 }, $push: { history: event } },
      { new: true, upsert: !stored, runValidators: true, setDefaultsOnInsert: true },
    );
    if (!settings) return res.status(409).json({ message: 'Settings changed. Reload the current version' });
    res.json({ settings: settingsView(settings) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'Settings changed. Reload the current version' });
    if (error.name === 'ValidationError') return res.status(400).json({ message: 'Invalid hospital settings' });
    res.status(500).json({ message: 'Unable to update hospital settings. Please try again' });
  }
}
