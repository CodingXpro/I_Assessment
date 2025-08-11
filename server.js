require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const connectDB = require('./config/db');
const apiRoutes = require('./routes/api');
const osutils = require('os-utils');
const cron = require('node-cron');
const Schedule = require('./models/Schedule');
const Message = require('./models/Message');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));


// Connect DB and then load schedules
connectDB().then(() => loadSchedules()).catch(err => {
  console.error('Failed to connect DB', err);
  process.exit(1);
});

app.use('/api', apiRoutes);

app.get('/', (req, res) => res.send('NodeJS Mongo Assessment API Running'));

const server = app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// CPU monitor — if CPU usage exceeds threshold, exit process (pm2 or other supervisor should restart it)
const interval = parseInt(process.env.CPU_CHECK_INTERVAL_MS || '5000', 10);
const threshold = parseFloat(process.env.CPU_THRESHOLD_PERCENT || '70');

setInterval(() => {
  osutils.cpuUsage((v) => {
    const percent = v * 100;
    if (percent >= threshold) {
      console.warn(`CPU usage high: ${percent.toFixed(2)}% — exiting to allow restart`);
      server.close(() => {
        process.exit(1);
      });
      setTimeout(() => process.exit(1), 5000);
    }
  });
}, interval);

// Load persisted schedules
async function loadSchedules() {
  try {
    const schedules = await Schedule.find({ active: true });
    schedules.forEach((sch) => {
      try {
        cron.schedule(sch.cron, async () => {
          try {
            await Message.create({ message: sch.message, day: sch.day, time: sch.time });
            console.log(`Executed scheduled job ${sch._id} - ${sch.message}`);
          } catch (e) {
            console.error('Error executing scheduled job', e);
          }
        });
        console.log('Loaded schedule:', sch._id, sch.cron);
      } catch (e) {
        console.error('Failed to load schedule', sch._id, e.message);
      }
    });
  } catch (err) {
    console.error('Error loading schedules from DB', err.message);
  }
}

module.exports = app;
