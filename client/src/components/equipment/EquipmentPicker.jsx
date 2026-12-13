import React from 'react';
import { Minus, Plus } from 'lucide-react';

export default function EquipmentPicker({ items = [], quantities, onChange }) {
  return (
    <div className="equipment-picker">
      {items.map((item) => {
        const quantity = quantities[item.id] || 0;
        return (
          <div className="equipment-row" key={item.id}>
            <div><strong>{item.name}</strong><span>{item.available} available</span></div>
            <div className="stepper">
              <button type="button" aria-label={`Remove ${item.name}`} disabled={quantity <= 0} onClick={() => onChange(item.id, Math.max(0, quantity - 1))}><Minus size={16} /></button>
              <span aria-live="polite">{quantity}</span>
              <button type="button" aria-label={`Add ${item.name}`} disabled={quantity >= item.available} onClick={() => onChange(item.id, Math.min(item.available, quantity + 1))}><Plus size={16} /></button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
