import { http } from './http.js';
export const listEquipment = async (params) => (await http.get('/equipment', { params })).data.data;
export const getEquipmentAvailability = async (params) => (await http.get('/equipment/availability', { params })).data.data;
export const createEquipment = async (body) => (await http.post('/equipment', body)).data.data;
export const updateEquipment = async (id, body) => (await http.put(`/equipment/${id}`, body)).data.data;
export const deleteEquipment = async (id) => (await http.delete(`/equipment/${id}`)).data.data;
