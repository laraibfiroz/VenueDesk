export function validateBooking(values, venue, config) {
  const errors = {};
  if (!values.venueId) errors.venueId = 'Choose a venue.';
  if (!values.date) errors.date = 'Choose a date.';
  if (!values.startTime) errors.startTime = 'Choose a start time.';
  if (!values.endTime) errors.endTime = 'Choose an end time.';
  if (!values.title || values.title.trim().length < 3) errors.title = 'Title must be at least 3 characters.';
  if (values.title && values.title.length > 100) errors.title = 'Title cannot exceed 100 characters.';
  if (!Number.isInteger(Number(values.attendees)) || Number(values.attendees) < 1) {
    errors.attendees = 'Attendees must be at least 1.';
  } else if (venue && Number(values.attendees) > venue.capacity) {
    errors.attendees = `Attendees cannot exceed capacity (${venue.capacity}).`;
  }
  if (values.startTime && values.endTime) {
    if (values.endTime <= values.startTime) errors.endTime = 'End time must be after start time.';
  }
  if (values.purpose && values.purpose.length > 500) errors.purpose = 'Purpose cannot exceed 500 characters.';
  return errors;
}
