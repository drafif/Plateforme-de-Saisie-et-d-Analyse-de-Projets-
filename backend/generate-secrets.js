const crypto = require('crypto');

const secret1 = crypto.randomBytes(32).toString('hex');
const secret2 = crypto.randomBytes(32).toString('hex');

console.log('JWT_SECRET=' + secret1);
console.log('JWT_REFRESH_SECRET=' + secret2);
