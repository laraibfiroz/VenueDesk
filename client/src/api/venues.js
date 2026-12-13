import { http } from './http.js';
export const listVenues = async (params) => (await http.get('/venues', { params })).data.data;
export const getVenue = async (id) => (await http.get(`/venues/${id}`)).data.data;
export const getVenueAvailability = async (id, date) => (await http.get(`/venues/${id}/availability`, { params: { date } })).data.data;
export const createVenue = async (body) => (await http.post('/venues', body)).data.data;
export const updateVenue = async (id, body) => (await http.put(`/venues/${id}`, body)).data.data;
export const deleteVenue = async (id) => (await http.delete(`/venues/${id}`)).data.data;
