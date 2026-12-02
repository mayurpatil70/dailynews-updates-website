// Vercel serverless entry: every /api/* request (and /sitemap.xml) is rewritten here by vercel.json.
const { handler } = require('../server/router');

module.exports = handler;
module.exports.config = { maxDuration: 20 };
