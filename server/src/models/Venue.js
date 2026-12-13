import mongoose from 'mongoose';

const timeRegex = /^([01]\d|2[0-3]):(00|30)$/;
const venueSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  location: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  capacity: { type: Number, required: true, integer: true, min: 1, max: 5000 },
  facilities: {
    type: [String],
    validate: {
      validator(value) { return value.length <= 20 && value.every((item) => item.length >= 1 && item.length <= 40); },
      message: 'Facilities must contain at most 20 items of 1–40 characters.'
    },
    default: []
  },
  openTime: { type: String, default: '08:00', match: timeRegex },
  closeTime: { type: String, default: '20:00', match: timeRegex },
  isActive: { type: Boolean, default: true },
  bookingVersion: { type: Number, default: 0 }
}, { timestamps: true });

venueSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
venueSchema.pre('validate', function () {
  if (this.closeTime <= this.openTime) this.invalidate('closeTime', 'Close time must be later than open time.');
});
venueSchema.set('toJSON', {
  transform(doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.bookingVersion;
    return ret;
  }
});

export const Venue = mongoose.model('Venue', venueSchema);
