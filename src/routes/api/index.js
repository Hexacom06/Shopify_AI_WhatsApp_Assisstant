// src/routes/api/index.js
import { Router } from 'express';
import settings from './settings.js';
import metrics from './metrics.js';

const router = Router();

// mount feature groups under /api/*
router.use('/settings', settings);  // /api/settings, /api/settings/acr
router.use('/metrics', metrics);    // /api/metrics

export default router;
