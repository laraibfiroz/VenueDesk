import React from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader.jsx';
import BookingForm from '../components/bookings/BookingForm.jsx';

export default function NewBookingPage() {
  const [searchParams] = useSearchParams();
  return (
    <div className="page">
      <PageHeader title="New booking" subtitle="Request a venue and equipment" />
      <BookingForm initial={{
        venueId: searchParams.get('venueId') || '',
        date: searchParams.get('date') || '',
        startTime: searchParams.get('startTime') || '',
        endTime: searchParams.get('endTime') || ''
      }} />
    </div>
  );
}
