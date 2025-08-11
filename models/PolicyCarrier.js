const mongoose = require('mongoose');
const PolicyCarrierSchema = new mongoose.Schema({
  companyName: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model('PolicyCarrier', PolicyCarrierSchema);
