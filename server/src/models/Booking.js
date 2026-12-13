import mongoose from 'mongoose';
import { formatLocalDate, formatLocalTime } from '../utils/time.js';

const bookingSchema = new mongoose.Schema({
  venue: { type: mongoose.Schema.Types.ObjectId, ref: 'Venue', required: true },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
  purpose: { type: String, trim: true, maxlength: 500, default: '' },
  attendees: { type: Number, required: true, integer: true, min: 1 },
  startAt: { type: Date, required: true },
  endAt: { type: Date, required: true },
  equipment: [{
    _id: false,
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Equipment', required: true },
    quantity: { type: Number, required: true, integer: true, min: 1, max: 100 }
  }],
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'cancelled'], default: 'pending' },
  decisionNote: { type: String, trim: true, maxlength: 300, default: '' },
  decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  decidedAt: { type: Date }
}, { timestamps: true });

bookingSchema.index({ venue: 1, status: 1, startAt: 1, endAt: 1 });
bookingSchema.index({ requestedBy: 1, createdAt: -1 });
bookingSchema.index({ status: 1, startAt: 1 });

bookingSchema.pre('validate', function () {
  if (this.endAt && this.startAt && this.endAt <= this.startAt) this.invalidate('endAt', 'End time must be after start time.');
  if (this.equipment.length > 10) this.invalidate('equipment', 'A booking cannot contain more than 10 equipment lines.');
  const ids = this.equipment.map((line) => line.item?.toString());
  if (new Set(ids).size !== ids.length) this.invalidate('equipment', 'Equipment items cannot be duplicated.');
});

bookingSchema.virtual('date').get(function () { return formatLocalDate(this.startAt); });
bookingSchema.virtual('startTime').get(function () { return formatLocalTime(this.startAt); });
bookingSchema.virtual('endTime').get(function () { return formatLocalTime(this.endAt); });

bookingSchema.set('toJSON', {
  virtuals: true,
  transform(doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    if (ret.venue && ret.venue._id) {
      ret.venue = { id: ret.venue._id.toString(), name: ret.venue.name, location: ret.venue.location };
    }
    if (ret.requestedBy && ret.requestedBy._id) {
      ret.requestedBy = { id: ret.requestedBy._id.toString(), name: ret.requestedBy.name, email: ret.requestedBy.email };
    }
    if (Array.isArray(ret.equipment)) {
      ret.equipment = ret.equipment.map((line) => ({
        item: line.item && line.item._id
          ? { id: line.item._id.toString(), name: line.item.name }
          : line.item,
        quantity: line.quantity
      }));
    }
    return ret;
  }
});

export const Booking = mongoose.model('Booking', bookingSchema);
