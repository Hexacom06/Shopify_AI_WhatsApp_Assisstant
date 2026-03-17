// src/middlewares/ensureScopes.js
export function ensureScopes(requiredCsv) {
  const required = String(requiredCsv).split(',').map(s => s.trim()).filter(Boolean);
  return (req, res, next) => {
    const granted = String(req.shop?.scopes || '').split(',').map(s => s.trim());
    const missing = required.filter(r => !granted.includes(r));
    if (missing.length) {
      return res.status(403).json({
        statusCode: 403,
        message: `Missing scopes: ${missing.join(', ')}. Please update/install the app to grant these.`,
        required,
        granted,
      });
    }
    next();
  };
}
