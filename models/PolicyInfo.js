const mongoose = require('mongoose');
const PolicyInfoSchema = new mongoose.Schema({
  policyNumber: { type: String, required: true, index: true },
 policyStartDate: { type: Date },
  policyEndDate: { type: Date },
  policyCategoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'PolicyCategory' },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'PolicyCarrier' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  
  createdAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model('PolicyInfo', PolicyInfoSchema);

// const policyInfoSchema = new mongoose.Schema({
//   policyNumber: { type: String, required: true },
//   policyStartDate: { type: Date },
//   policyEndDate: { type: Date },
//   policyCategoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'PolicyCategory' },
//   companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'PolicyCarrier' },
//   userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
// });

