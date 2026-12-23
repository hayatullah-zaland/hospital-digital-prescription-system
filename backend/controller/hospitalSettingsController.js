import mongoose from 'mongoose';
import HospitalSettings, { defaultHospitalSettings } from '../models/HospitalSettings.js';

function settingsView(settings) {
  return {
    hospitalName: settings.hospitalName, logo: settings.logo || '', address: settings.address, phone: settings.phone,
    email: settings.email, timeZone: settings.timeZone, version: settings.version,
    updatedAt: settings.updatedAt || null,
    lowStockThreshold: settings.lowStockThreshold ?? defaultHospitalSettings.lowStockThreshold,
    expiryWarningDays: settings.expiryWarningDays ?? defaultHospitalSettings.expiryWarningDays,
  };
}

// د Login لپاره یوازې عام نوم او لوګو ورکوو؛ نور تنظیمات نه خپروو.
export async function getHospitalBranding(req, res) {
  try {
    const settings = await HospitalSettings.findById('hospital').select('hospitalName logo -_id').lean();
    res.json({ branding: { hospitalName: settings?.hospitalName || defaultHospitalSettings.hospitalName, logo: settings?.logo || '' } });
  } catch {
    res.status(500).json({ message: 'Unable to load hospital branding. Please try again' });
  }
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
    const next = { hospitalName: current.hospitalName, logo: current.logo || '', address: current.address, phone: current.phone, email: current.email,
      lowStockThreshold: current.lowStockThreshold ?? defaultHospitalSettings.lowStockThreshold,
      expiryWarningDays: current.expiryWarningDays ?? defaultHospitalSettings.expiryWarningDays,
    };
    if (req.body.hospitalName !== undefined) next.hospitalName = req.body.hospitalName.trim();
    if (req.body.address !== undefined) next.address = req.body.address.trim();
    if (req.body.phone !== undefined) next.phone = req.body.phone.trim();
    if (req.body.email !== undefined) next.email = req.body.email.trim();
    if (req.body.logo !== undefined) next.logo = req.body.logo;
    if (req.body.lowStockThreshold !== undefined) next.lowStockThreshold = req.body.lowStockThreshold;
    if (req.body.expiryWarningDays !== undefined) next.expiryWarningDays = req.body.expiryWarningDays;
    const changes = [];
    for (const field of ['hospitalName', 'address', 'phone', 'email', 'lowStockThreshold', 'expiryWarningDays']) {
      const before = current[field] ?? defaultHospitalSettings[field];
      if (before !== next[field]) changes.push({ field, before: String(before), after: String(next[field]) });
    }
    // انځور په history کې نه نقلوو؛ یوازې د بدلون نښه ساتو.
    if ((current.logo || '') !== next.logo) changes.push({ field: 'logo', before: current.logo ? 'Image set' : '', after: next.logo ? 'Image set' : '' });
    if (changes.length === 0) return res.status(400).json({ message: 'Send an actual settings change' });
    const event = {
      _id: new mongoose.Types.ObjectId(), actor: req.user._id, action: 'hospital_settings_updated',
      targetType: 'hospital_settings', targetId: 'hospital', at: new Date(), reason: req.body.reason.trim(),
      previousVersion: current.version, version: current.version + 1, changes,
    };
    // version شرط او history push یو atomic عملیات دي؛ جلا audit لیکنه نه غواړي.
    const settings = await HospitalSettings.findOneAndUpdate(
      { _id: 'hospital', version: current.version },
      { $set: { hospitalName: next.hospitalName, logo: next.logo, address: next.address, phone: next.phone, email: next.email, lowStockThreshold: next.lowStockThreshold, expiryWarningDays: next.expiryWarningDays, updatedBy: req.user._id }, $inc: { version: 1 }, $push: { history: event } },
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
