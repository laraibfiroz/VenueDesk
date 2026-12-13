import { Equipment } from '../models/Equipment.js';
import { AppError } from '../utils/AppError.js';
import { equipmentAvailability } from '../services/availability.service.js';
import { isThirtyMinuteGrid, localToUtc } from '../utils/time.js';

export async function listEquipment(req, res) {
  const includeInactive = req.user?.role === 'coordinator' && req.validated.query.includeInactive === 'true';
  const filter = includeInactive ? {} : { isActive: true };
  const items = await Equipment.find(filter).sort({ name: 1 });
  res.json({ data: items });
}

export async function createEquipment(req, res) {
  const item = await Equipment.create(req.validated.body);
  res.status(201).json({ data: item });
}

export async function updateEquipment(req, res) {
  const item = await Equipment.findById(req.validated.params.id);
  if (!item) throw new AppError(404, 'NOT_FOUND', 'Equipment not found.');
  Object.assign(item, req.validated.body);
  await item.save();
  res.json({ data: item });
}

export async function deleteEquipment(req, res) {
  const item = await Equipment.findById(req.validated.params.id);
  if (!item) throw new AppError(404, 'NOT_FOUND', 'Equipment not found.');
  item.isActive = false;
  await item.save();
  res.json({ data: item });
}

export async function getEquipmentAvailability(req, res) {
  const { date, startTime, endTime } = req.validated.query;
  if (!isThirtyMinuteGrid(startTime) || !isThirtyMinuteGrid(endTime)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.');
  }
  const startAt = localToUtc(date, startTime);
  const endAt = localToUtc(date, endTime);
  if (endAt <= startAt) throw new AppError(400, 'VALIDATION_ERROR', 'End time must be after start time.');
  res.json({ data: await equipmentAvailability(date, startTime, endTime) });
}
