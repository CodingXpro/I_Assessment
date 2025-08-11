const mongoose = require('mongoose');
const UserSchema = new mongoose.Schema({
  firstname: { type: String, required: true },
  dob: Date,
  address: String,
  phoneNumber: String,
  state: String,
  zipCode: String,
  email: { type: String, index: true },
  gender: String,
  userType: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);
