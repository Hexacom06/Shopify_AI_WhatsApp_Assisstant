import { prisma } from '../db/prisma.js';

const mapShortToDbName = (short) => {
  const s = String(short || '').toLowerCase();
  if (s === 'order') return 'ORDER_DEFAULT';
  if (s === 'acr') return 'ACR_DEFAULT';
  return null;
};

const DEFAULTS = {
  ORDER_DEFAULT:
    'Hi {{first_name}}, thank you for your purchase of {{total_price}}. Your order {{order_id}} {{items}} is getting ready. The order will be sent to {{order_shipping_address}} {{order_city}}. You can view your order here: {{order_status_url}}',
  ACR_DEFAULT:
    'Hey {{first_name}}, We noticed you left items in your cart. Here is a link to complete your purchase and confirm the order: {{abandoned_checkout_url}}',
  PLACEHOLDERS: [
    'first_name',
    'customer_name',
    'phone',
    'total_price',
    'items',
    'order_id',
    'order_status_url',
    'abandoned_checkout_url',
    'order_shipping_address',
    'order_city',
  ],
};

function normalizePlaceholders(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {
      // ignore parse error, fall back
    }
  }
  return DEFAULTS.PLACEHOLDERS;
}

export async function getTemplate(req, res) {
  try {
    const name = mapShortToDbName(req.params.type);
    const shopId = req.shop?.id;
    if (!name || !shopId) {
      return res.status(400).json({ statusCode: 400, message: 'Invalid type' });
    }

    const row = await prisma.template.findUnique({
      where: { shopId_name: { shopId, name } },
    });

    if (!row) {
      return res.json({
        statusCode: 200,
        data: { content: DEFAULTS[name], placeholders: DEFAULTS.PLACEHOLDERS },
      });
    }

    return res.json({
      statusCode: 200,
      data: {
        content: row.body,
        placeholders: normalizePlaceholders(
          row.placeholdersJson ?? DEFAULTS.PLACEHOLDERS
        ),
      },
    });
  } catch (e) {
    console.error('[templates/getTemplate] fail', e);
    return res
      .status(500)
      .json({ statusCode: 500, message: 'Failed to load template' });
  }
}

export async function saveTemplate(req, res) {
  try {
    const name = mapShortToDbName(req.params.type);
    const shopId = req.shop?.id;
    // in src/routes/templatesRoutes.js, inside the PUT handler before persisting:
    console.log('[templates:PUT]', {
      shopId: req.shop?.id,
      type: req.params.type,
      contentSample: String(req.body?.content || '').slice(0, 40),
      placeholdersCount: Array.isArray(req.body?.placeholders)
        ? req.body.placeholders.length
        : 'n/a',
    });

    if (!name || !shopId) {
      return res.status(400).json({ statusCode: 400, message: 'Invalid type' });
    }

    const { content, placeholders } = req.body || {};
    if (!content) {
      return res
        .status(400)
        .json({ statusCode: 400, message: 'Missing content' });
    }

    const row = await prisma.template.upsert({
      where: { shopId_name: { shopId, name } },
      create: {
        shopId,
        name,
        channelName: name.toLowerCase(),
        category: 'utility',
        language: 'en',
        body: String(content),
        placeholdersJson: Array.isArray(placeholders) ? placeholders : [],
        status: 'approved',
      },
      update: {
        body: String(content),
        placeholdersJson: Array.isArray(placeholders)
          ? placeholders
          : undefined,
      },
    });

    return res.json({
      statusCode: 200,
      data: {
        content: row.body,
        placeholders: normalizePlaceholders(row.placeholdersJson ?? []),
      },
    });
  } catch (e) {
    console.error('[templates/saveTemplate] fail', e);
    return res
      .status(500)
      .json({ statusCode: 500, message: 'Failed to save template' });
  }
}
