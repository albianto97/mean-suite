import express from 'express';

import {
  checkItem,
  createPreset,
  createTrip,
  deletePreset,
  deleteTrip,
  duplicateTrip,
  exportTripJson,
  generateTrip,
  getSettings,
  getTrip,
  listPresets,
  listTrips,
  shareTrip,
  unshareTrip,
  updateItems,
  updateSettings,
  updateTrip,
} from '../controllers/valigia.controller.js';
import { requireAuth, requireProjectAccess } from '../../../../middleware/auth.js';

const router = express.Router();

router.use((req, _res, next) => {
  req.projectKey = 'valigia';
  next();
});
router.use(requireAuth, requireProjectAccess);

router.post('/trips/generate', generateTrip);
router.post('/trips', createTrip);
router.get('/trips', listTrips);
router.get('/trips/:id', getTrip);
router.put('/trips/:id', updateTrip);
router.patch('/trips/:id/items', updateItems);
router.patch('/trips/:id/check', checkItem);
router.post('/trips/:id/duplicate', duplicateTrip);
router.delete('/trips/:id', deleteTrip);
router.post('/trips/:id/share', shareTrip);
router.delete('/trips/:id/share/:userId', unshareTrip);
router.get('/trips/:id/export.json', exportTripJson);

router.get('/settings', getSettings);
router.put('/settings', updateSettings);

router.get('/presets', listPresets);
router.post('/presets', createPreset);
router.delete('/presets/:id', deletePreset);

export default router;
