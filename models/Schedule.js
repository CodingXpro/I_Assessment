const mongoose = require('mongoose');
const ScheduleSchema = new mongoose.Schema({
  name: { type: String },
  message: { type: String, required: true },
  day: { type: String, required: true },
  time: { type: String, required: true },
  cron: { type: String, required: true },
  active: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model('Schedule', ScheduleSchema);
