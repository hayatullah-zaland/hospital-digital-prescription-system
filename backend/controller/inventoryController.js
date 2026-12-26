import mongoose from 'mongoose';
import Medicine from '../models/Medicine.js';
import InventoryBatch from '../models/InventoryBatch.js';
import InventoryMovement from '../models/InventoryMovement.js';
import HospitalSettings, { defaultHospitalSettings } from '../models/HospitalSettings.js';
import { catalogSource } from '../models/Ingredient.js';
import { hashSafetyValue } from '../services/prescriptionSafetyData.js';
import { workflowFailure, workflowError, workflowTransaction, requireWorkflowPharmacy, workflowAudit } from '../services/pharmacyWorkflow.js';

export async function receiveInventory(req, res) {
  try {
    const result = await workflowTransaction(async session => {
      await requireWorkflowPharmacy(req.params.id, req.user, session);
      const body = req.body;
      const requestId = body.requestId.toLowerCase();
      const requestHash = hashSafetyValue({ pharmacy: req.params.id.toLowerCase(), medicine: body.medicineId.toLowerCase(), batchNumber: body.batchNumber.trim().toUpperCase(), expiresAt: new Date(body.expiresAt).toISOString(), quantity: body.quantity, reason: body.reason.trim() });
      const previous = await InventoryMovement.findOne({ actor: req.user._id, requestId }).session(session);
      if (previous) {
        if (previous.kind !== 'receipt' || previous.requestHash !== requestHash) workflowFailure(409, 'requestId already used with different details');
        return { batch: await InventoryBatch.findById(previous.batch).session(session), replayed: true };
      }
      const medicine = await Medicine.findOne({ _id: body.medicineId, isActive: true, mode: 'simulated', source: catalogSource.source, sourceVersion: catalogSource.sourceVersion }).session(session);
      if (!medicine) workflowFailure(404, 'Current active simulated medicine not found');
      const [batch] = await InventoryBatch.create([{ pharmacy: req.params.id, medicine: medicine._id, batchNumber: body.batchNumber.trim().toUpperCase(), expiresAt: new Date(body.expiresAt), quantity: body.quantity, receivedBy: req.user._id }], { session });
      await InventoryMovement.create([{ pharmacy: batch.pharmacy, batch: batch._id, medicine: batch.medicine, actor: req.user._id, kind: 'receipt', delta: body.quantity, balance: body.quantity, requestId, requestHash, operationKey: String(req.user._id) + ':' + requestId, reason: body.reason.trim() }], { session });
      await workflowAudit(session, req.user, 'inventory_received', 'inventory_batch', batch._id, body.reason.trim());
      return { batch, replayed: false };
    });
    res.status(result.replayed ? 200 : 201).json({ ...result, catalog: catalogSource });
  } catch (error) { workflowError(res, error); }
}

export async function adjustInventory(req, res) {
  try {
    const result = await workflowTransaction(async session => {
      const batch = await InventoryBatch.findById(req.params.id).session(session);
      if (!batch) workflowFailure(404, 'Batch not found');
      await requireWorkflowPharmacy(batch.pharmacy, req.user, session);
      const body = req.body;
      const requestId = body.requestId.toLowerCase();
      const requestHash = hashSafetyValue({ batch: batch.id, delta: body.delta, version: body.version, reason: body.reason.trim() });
      const previous = await InventoryMovement.findOne({ actor: req.user._id, requestId }).session(session);
      if (previous) {
        if (previous.kind !== 'adjustment' || previous.requestHash !== requestHash) workflowFailure(409, 'requestId already used with different details');
        return { batch, replayed: true };
      }
      if (batch.version !== body.version) workflowFailure(409, 'Reload the current batch version');
      const quantity = batch.quantity + body.delta;
      if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > 1000000) workflowFailure(409, 'Adjustment exceeds the stock bounds');
      if (body.delta > 0 && batch.expiresAt <= new Date()) workflowFailure(409, 'Expired batch cannot receive additional stock');
      batch.quantity = quantity;
      await batch.save({ session });
      await InventoryMovement.create([{ pharmacy: batch.pharmacy, batch: batch._id, medicine: batch.medicine, actor: req.user._id, kind: 'adjustment', delta: body.delta, balance: quantity, requestId, requestHash, operationKey: String(req.user._id) + ':' + requestId, reason: body.reason.trim() }], { session });
      await workflowAudit(session, req.user, 'inventory_adjusted', 'inventory_batch', batch._id, body.reason.trim());
      return { batch, replayed: false };
    });
    res.json({ ...result, catalog: catalogSource });
  } catch (error) { workflowError(res, error); }
}

export async function getInventory(req, res) {
  try {
    await requireWorkflowPharmacy(req.params.id, req.user);
    const filter = { pharmacy: req.params.id };
    const { page, limit, skip } = req.workflowPage;
    let Model = InventoryBatch;
    let sort = { expiresAt: 1, _id: 1 };
    if (req.params.action === 'movements') { Model = InventoryMovement; sort = { createdAt: -1, _id: -1 }; }
    const records = await Model.find(filter).sort(sort).skip(skip).limit(limit).lean();
    const total = await Model.countDocuments(filter);
    const checkedAt = new Date();
    let alertSettings;
    if (Model === InventoryBatch) {
      const settings = await HospitalSettings.findById('hospital').select('lowStockThreshold expiryWarningDays').lean();
      alertSettings = {
        lowStockThreshold: settings?.lowStockThreshold ?? defaultHospitalSettings.lowStockThreshold,
        expiryWarningDays: settings?.expiryWarningDays ?? defaultHospitalSettings.expiryWarningDays,
      };
      const warningEnd = checkedAt.getTime() + alertSettings.expiryWarningDays * 86400000;
      // یوازې موجود او نه ختم شوی سټاک نښه کوو؛ د درملو سپارلو قواعد نه بدلوو.
      for (const batch of records) {
        const expiresAt = new Date(batch.expiresAt).getTime();
        const usable = batch.quantity > 0 && expiresAt > checkedAt.getTime();
        batch.alerts = { lowStock: usable && batch.quantity <= alertSettings.lowStockThreshold, expiringSoon: usable && expiresAt <= warningEnd };
      }
    }
    res.json({ records, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }, catalog: catalogSource, alertSettings, checkedAt });
  } catch (error) { workflowError(res, error); }
}

export async function inventorySummary(req, res) {
  try {
    await requireWorkflowPharmacy(req.params.id, req.user);
    const now = new Date();
    const totals = await InventoryBatch.aggregate([
      { $match: { pharmacy: new mongoose.Types.ObjectId(req.params.id) } },
      { $group: { _id: null, batches: { $sum: 1 }, units: { $sum: '$quantity' },
        expiredUnits: { $sum: { $cond: [{ $lte: ['$expiresAt', now] }, '$quantity', 0] } },
        usableUnits: { $sum: { $cond: [{ $gt: ['$expiresAt', now] }, '$quantity', 0] } } } },
      { $project: { _id: 0 } },
    ]);
    res.json({ summary: totals[0] || { batches: 0, units: 0, expiredUnits: 0, usableUnits: 0 }, catalog: catalogSource, checkedAt: now });
  } catch (error) { workflowError(res, error); }
}
