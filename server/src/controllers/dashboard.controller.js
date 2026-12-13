import { memberSummary, coordinatorSummary } from '../services/dashboard.service.js';

export async function getDashboard(req, res) {
  const data = req.user.role === 'coordinator'
    ? await coordinatorSummary()
    : await memberSummary(req.user);
  res.json({ data });
}
