import mongoose from 'mongoose';

const equipmentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
  description: { type: String, trim: true, maxlength: 300, default: '' },
  totalQuantity: { type: Number, required: true, integer: true, min: 0, max: 1000 },
  isActive: { type: Boolean, default: true },
  bookingVersion: { type: Number, default: 0 }
}, { timestamps: true });

equipmentSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
equipmentSchema.set('toJSON', {
  transform(doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.bookingVersion;
    return ret;
  }
});

export const Equipment = mongoose.model('Equipment', equipmentSchema);
