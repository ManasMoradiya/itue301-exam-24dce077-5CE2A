const NodeCache = require('node-cache');

// 60-second TTL cache for frequently accessed doctor listings
const cache = new NodeCache({ stdTTL: 60, checkperiod: 15 });

module.exports = cache;
