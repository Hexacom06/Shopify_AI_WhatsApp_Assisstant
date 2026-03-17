// make sure these are already imported the same way you had before:
import express from 'express';
import requireSessionToken from '../middlewares/requireSessionToken.js';
import resolveShop from '../middlewares/resolveShop.js';
import { listOrders, listAbandoned } from '../controllers/manualController.js';
import { ensureScopes } from '../middlewares/ensureScopes.js';

const router = express.Router();

// Existing endpoints — wrap in a small logger to see root cause quickly
router.get(
  '/orders',
  requireSessionToken,
  resolveShop,
  ensureScopes('read_orders'),
  async (req, res) => {
    try {
      return await listOrders(req, res);
    } catch (e) {
      console.error('[manual/orders] unhandled', e);
      return res
        .status(500)
        .json({
          message: 'Failed to list orders',
          error: String(e?.message || e),
        });
    }
  }
);

router.get(
  '/abandoned',
  requireSessionToken,
  resolveShop,
  ensureScopes('read_checkouts'),
  async (req, res) => {
    try {
      return await listAbandoned(req, res);
    } catch (e) {
      console.error('[manual/abandoned] unhandled', e);
      return res
      .status(500)
      .json({
        message: 'Failed to list abandoned checkouts',
        error: String(e?.message || e),
        });
    }
  }
);

export default router;
