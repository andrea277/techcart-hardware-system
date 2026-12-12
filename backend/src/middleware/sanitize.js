function cleanValue(val) {
  if (typeof val === 'string') {
    return val.replace(/</g, '&lt;').replace(/>/g, '&gt;').trim();
  }
  if (Array.isArray(val)) {
    const cleaned = [];
    for (let i = 0; i < val.length; i++) {
      cleaned.push(cleanValue(val[i]));
    }
    return cleaned;
  }
  if (val && typeof val === 'object') {
    const cleanedObj = {};
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      cleanedObj[key] = cleanValue(val[key]);
    }
    return cleanedObj;
  }
  return val;
}

function sanitizeRequest(req, res, next) {
  if (req.body) {
    req.body = cleanValue(req.body);
  }
  if (req.query) {
    req.query = cleanValue(req.query);
  }
  if (req.params) {
    req.params = cleanValue(req.params);
  }
  next();
}

module.exports = sanitizeRequest;