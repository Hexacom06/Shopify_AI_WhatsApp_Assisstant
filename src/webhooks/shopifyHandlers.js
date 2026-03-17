// src/webhooks/shopifyHandlers.js
import { DeliveryMethod } from '@shopify/shopify-api';
import { onCheckoutsUpdate } from './handlers/checkoutsUpdate.js';
import { onOrdersCreate } from './handlers/ordersCreate.js';
import { onAppUninstalled } from './handlers/appUninstalled.js';

export default function buildShopifyWebhookHandlers() {
  const cbUrl = '/webhook/shopify';
  return {
    CHECKOUTS_UPDATE: {
      deliveryMethod: DeliveryMethod.Http,
      callbackUrl: cbUrl,
      callback: onCheckoutsUpdate,
    },
    ORDERS_CREATE: {
      deliveryMethod: DeliveryMethod.Http,
      callbackUrl: cbUrl,
      callback: onOrdersCreate,
    },
    APP_UNINSTALLED: {
      deliveryMethod: DeliveryMethod.Http,
      callbackUrl: cbUrl,
      callback: onAppUninstalled,
    },
  };
}
