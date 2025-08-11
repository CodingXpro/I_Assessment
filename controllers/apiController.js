const path = require('path');
const { Worker } = require('worker_threads');
const cron = require('node-cron');

const Agent = require('../models/Agent');
const User = require('../models/User');
const Account = require('../models/Account');
const PolicyCategory = require('../models/PolicyCategory');
const PolicyCarrier = require('../models/PolicyCarrier');
const PolicyInfo = require('../models/PolicyInfo');
const Message = require('../models/Message');
const Schedule = require('../models/Schedule');

exports.uploadFile = (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'File is required' });

  const worker = new Worker(path.join(__dirname, '..', 'workers', 'uploadWorker.js'), {
    workerData: { filePath: req.file.path, originalName: req.file.originalname }
  });

  let responded = false;
  worker.on('message', (msg) => {
    if (!responded) {
      responded = true;
      res.json({ success: true, result: msg });
    }
  });

  worker.on('error', (err) => {
    console.error('Worker error', err);
    if (!responded) res.status(500).json({ error: err.message });
  });

  worker.on('exit', (code) => {
    if (code !== 0) console.warn('Worker stopped with exit code', code);
  });
};

exports.getPoliciesByUser = async (req, res) => {
  try {
    const user = await User.findOne({ firstname: req.params.username });
    console.log("user find that :",user);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const policies = await PolicyInfo.find({ userId: user._id })
      .populate('policyCategoryId')
      .populate('companyId')
      .populate('accountId')
      .populate('agentId');
    res.json({ user, policies });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAggregateByUser = async (req, res) => {
  try {
    const agg = await PolicyInfo.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $group: {
          _id: { userId: '$user._id', firstName: '$user.firstName' },
          totalPolicies: { $sum: 1 },
          policies: { $push: '$policyNumber' }
        }
      },
      {
        $project: {
          _id: 0,
          userId: '$_id.userId',
          firstName: '$_id.firstName',
          totalPolicies: 1,
          policies: 1
        }
      }
    ]);
    res.json(agg);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.scheduleMessage = async (req, res) => {
  try {
    const { message, day, time, name } = req.body;
    if (!message || !day || !time) return res.status(400).json({ error: 'message, day, time are required' });

    const [hourStr, minuteStr] = time.split(':');
    const hour = parseInt(hourStr, 10);
    const minute = parseInt(minuteStr, 10);
    const dayField = day;

    const cronExpr = `${minute} ${hour} * * ${dayField}`;

    const sch = await Schedule.create({ name: name || `job-${Date.now()}`, message, day, time, cron: cronExpr });

    cron.schedule(cronExpr, async () => {
      try {
        await Message.create({ message, day, time });
        console.log(`Inserted scheduled message: ${message} at ${time} on ${day}`);
      } catch (e) {
        console.error('Error inserting scheduled message', e);
      }
    });

    return res.json({ scheduled: true, schedule: sch });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
