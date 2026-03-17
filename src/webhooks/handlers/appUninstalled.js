// src/webhooks/handlers/appUninstalled.js
export async function onAppUninstalled(_topic, shop /*, body, webhookId */) {
  try {
    const { handleAppUninstalled } = await import('../../controllers/uninstallController.js');
    const r = await handleAppUninstalled(shop);
    console.log(`[UNINSTALL] cleanup for ${shop}:`, r);
  } catch (e) {
    console.error('[UNINSTALL] handler failed:', e?.message || e);
  }
}
