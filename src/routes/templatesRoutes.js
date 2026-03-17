import express from 'express';
import { Router } from 'express';
import requireSessionToken from '../middlewares/requireSessionToken.js';
import resolveShop from '../middlewares/resolveShop.js';
import { getTemplate, saveTemplate } from '../controllers/templateController.js';

const router = Router();

// 1) Always accept JSON here
router.use(express.json({ limit: '1mb' }));

// 2) If a raw-body middleware ran earlier and left a Buffer in req.body,
//    coerce it back into a JS object safely.
router.use((req, _res, next) => {
  // quick debug
  // console.log('[templates] pre-coerce typeof body =', typeof req.body, 'isBuffer=', Buffer.isBuffer(req.body));

  if (
    req.method === 'PUT' &&
    req.is('application/json') &&
    Buffer.isBuffer(req.body)
  ) {
    try {
      const text = req.body.toString('utf8');
      req.body = text ? JSON.parse(text) : {};
    } catch (e) {
      // fall through; controller will return a clean 400
      req.body = {};
    }
  }
  next();
});

// (optional) visibility while debugging
router.use((req, _res, next) => {
  if (req.method === 'PUT') {
    const b = req.body;
    const preview =
      b && typeof b === 'object'
        ? JSON.stringify({ keys: Object.keys(b) })
        : String(b);
    console.log('[templates] CT=', req.headers['content-type'], 'BODY=', preview);
  }
  next();
});

function ensureType(req, res, next) {
  const t = String(req.params.type || '').toLowerCase();
  if (t !== 'order' && t !== 'acr') {
    return res
      .status(400)
      .json({ statusCode: 407, message: 'Invalid type (must be "order" or "acr")' });
  }
  return next();
}

router.get('/:type', requireSessionToken, resolveShop, ensureType, getTemplate);
router.put('/:type', requireSessionToken, resolveShop, ensureType, saveTemplate);

export default router;
