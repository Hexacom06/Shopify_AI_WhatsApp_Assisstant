import { Router } from 'express';
import resolveShop from '../../middlewares/resolveShop.js';
import { prisma } from '../../db/prisma.js';

const router = Router();

/** GET /api/flows */
router.get('/flows', resolveShop, async (req, res) => {
  const { type } = req.query; // 'acr' | 'cod' | 'fulfillment' | 'upsell'
  // If you have a Flows table later, swap this to DB. Stub now:
  res.json({
    list: [{
      id: 'acr-default',
      type: type || 'acr',
      name: 'Abandoned Cart (Default)',
      language: 'en',
      aiDynamicTemplate: true,
      touches: [
        { idx: 0, enabled: true, delayMinutes: 15, message: 'Hey {firstName}, you left items in cart…', footer: '', image: null, buttons: [] },
      ],
      advanced: {},
    }],
  });
});

/** POST /api/flows */
router.post('/flows', resolveShop, async (req, res) => {
  // TODO: save to DB, now echo
  res.status(201).json(req.body || {});
});

/** GET /api/flows/{id} */
router.get('/flows/:id', resolveShop, async (req, res) => {
  res.json({
    id: req.params.id, type: 'acr', name: 'Flow', language: 'en',
    aiDynamicTemplate: true, touches: [], advanced: {},
  });
});

/** PUT /api/flows/{id} */
router.put('/flows/:id', resolveShop, async (req, res) => {
  // TODO: update; stub
  res.json({ ok: true });
});

/** DELETE /api/flows/{id} */
router.delete('/flows/:id', resolveShop, async (req, res) => {
  // TODO: delete; stub
  res.status(204).send();
});

/** POST /api/flows/{id}/enable */
router.post('/flows/:id/enable', resolveShop, async (req, res) => res.json({ ok: true }));

/** POST /api/flows/{id}/disable */
router.post('/flows/:id/disable', resolveShop, async (req, res) => res.json({ ok: true }));

/** POST /api/flows/preview */
router.post('/flows/preview', resolveShop, async (req, res) => {
  // TODO: simulate with AI; stub
  res.json({ preview: [{ touch: 0, text: 'Hello {firstName}, …' }] });
});

export default router;
