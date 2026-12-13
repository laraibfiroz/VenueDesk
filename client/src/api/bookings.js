import { http } from './http.js';
export const createBooking = async (body) => (await http.post('/bookings', body)).data.data;
export const listBookings = async (params) => (await http.get('/bookings', { params })).data;
export const getBooking = async (id) => (await http.get(`/bookings/${id}`)).data.data;
export const approveBooking = async (id, body) => (await http.patch(`/bookings/${id}/approve`, body)).data.data;
export const rejectBooking = async (id, body) => (await http.patch(`/bookings/${id}/reject`, body)).data.data;
export const cancelBooking = async (id, body) => (await http.patch(`/bookings/${id}/cancel`, body)).data.data;
