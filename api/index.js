const app = require('../backend/server');

module.exports = (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const subPath = url.searchParams.get('__path');
  if (subPath !== null) {
    url.searchParams.delete('__path');
    const qs = url.searchParams.toString();
    req.url = `/api/${subPath}${qs ? `?${qs}` : ''}`;
  }
  return app(req, res);
};
