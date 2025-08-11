const { parentPort, workerData } = require('worker_threads');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const xlsx = require('xlsx');
const mongoose = require('mongoose');

const Agent = require('../models/Agent');
const User = require('../models/User');
const Account = require('../models/Account');
const PolicyCategory = require('../models/PolicyCategory');
const PolicyCarrier = require('../models/PolicyCarrier');
const PolicyInfo = require('../models/PolicyInfo');

require('dotenv').config();

// MongoDB Connection
const connect = async () => {
  await mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });
};
function parseDate(val) {
  if (!val) return undefined;

  // Handle Excel serial numbers
  if (!isNaN(val) && val > 25569) {
    const utc_days = Math.floor(val - 25569);
    const utc_value = utc_days * 86400;                                        
    return new Date(utc_value * 1000);
  }

  // Handle normal date strings
  const d = new Date(String(val).trim());
  return isNaN(d.getTime()) ? undefined : d;
}

// CSV Parser
const parseCSV = (filePath) => {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', reject);
  });
};

// XLSX Parser
const parseXLSX = (filePath) => {
  const wb = xlsx.readFile(filePath);
  const wsName = wb.SheetNames[0];
  const ws = wb.Sheets[wsName];
  return xlsx.utils.sheet_to_json(ws);
};

// Helper to get first matching field
const get = (row, keys) => {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null) return String(row[k]).trim();
  }
  return undefined;
};

(async () => {
  try {
    await connect();
    const { filePath, originalName } = workerData;
    const ext = path.extname(originalName || filePath).toLowerCase();

    let rows = [];
    if (ext === '.csv') rows = await parseCSV(filePath);
    else rows = parseXLSX(filePath);

    // Caches to reduce DB queries
    const agentsCache = new Map();
    const usersCache = new Map();
    const accountsCache = new Map();
    const categoriesCache = new Map();
    const carriersCache = new Map();

    const created = { agents: 0, users: 0, accounts: 0, categories: 0, carriers: 0, policies: 0 };
    const skippedPolicies = [];

    for (const row of rows) {
      // Extract fields
      const agentName = get(row, ['Agent', 'Agent Name', 'agent', 'agent_name']);
      const firstname = get(row, ['first name', 'First Name', 'firstname', 'first_name']);
      const dob = get(row, ['DOB', 'dob']);
      const address = get(row, ['address', 'Address']);
      const phoneNumber = get(row, ['phone', 'Phone', 'phone number', 'Phone Number']);
      const state = get(row, ['state', 'State']);
      const zipCode = get(row, ['zip', 'Zip', 'zip code', 'Zip Code']);
      const email = get(row, ['email', 'Email']);
      const gender = get(row, ['gender', 'Gender']);
      const userType = get(row, ['userType', 'User Type', 'user_type']);

      const accountName = get(row, ['Account Name', 'account name', 'Account','account_name']);
      const categoryName = get(row, ['category_name', 'Policy Category', 'Policy Category(LOB)', 'LOB', 'category']);
      const companyName = get(row, ['company_name', 'Policy Carrier', 'company', 'Company Name']);

      const policyNumber = get(row, ['policy number', 'Policy Number', 'policyNumber','policy_number']);
      const policyStartDate = get(row, ['policy start date', 'Policy Start Date', 'policyStartDate','policy_start_date']);
      const policyEndDate = get(row, ['policy end date', 'Policy End Date', 'policyEndDate','policy_end_date']);

      // Agent

      let agentId;
      if (agentName) {
        if (agentsCache.has(agentName)) agentId = agentsCache.get(agentName);
        else {
          let agent = await Agent.findOne({ name: agentName });
          if (!agent) agent = await Agent.create({ name: agentName });
          agentsCache.set(agentName, agent._id);
          agentId = agent._id;
          created.agents++;
        }
      }

      // User
      let userId;
      if (firstname || email) {
        const userKey = email || firstname;
        if (usersCache.has(userKey)) userId = usersCache.get(userKey);
        else {
          let user = null;
          if (email) user = await User.findOne({ email });
          if (!user && firstname) user = await User.findOne({ firstname });

          if (!user) {
            user = await User.create({
              firstname: firstname || 'Unknown',
              dob: dob ? new Date(dob) : undefined,
              address,
              phoneNumber,
              state,
              zipCode,
              email,
              gender,
              userType
            });
            created.users++;
          }
          usersCache.set(userKey, user._id);
          userId = user._id;
        }
      }

      // Account
      let accountId;
      if (accountName) {
        if (accountsCache.has(accountName)) accountId = accountsCache.get(accountName);
        else {
          let acc = await Account.findOne({ accountName });
          if (!acc) acc = await Account.create({ accountName });
          accountsCache.set(accountName, acc._id);
          accountId = acc._id;
          created.accounts++;
        }
      }

      // Policy Category
      let categoryId;
      if (categoryName) {
        if (categoriesCache.has(categoryName)) categoryId = categoriesCache.get(categoryName);
        else {
          let cat = await PolicyCategory.findOne({ name: categoryName }); // FIXED
          if (!cat) cat = await PolicyCategory.create({ name: categoryName });
          categoriesCache.set(categoryName, cat._id);
          categoryId = cat._id;
          created.categories++;
        }
      }

      // Policy Carrier
      let carrierId;
      if (companyName) {
        if (carriersCache.has(companyName)) carrierId = carriersCache.get(companyName);
        else {
          let carr = await PolicyCarrier.findOne({ name: companyName }); // FIXED
          if (!carr) carr = await PolicyCarrier.create({ name: companyName });
          carriersCache.set(companyName, carr._id);
          carrierId = carr._id;
          created.carriers++;
        }
      }

      // Policy Info

    
      if (policyNumber && categoryId && carrierId && userId) {
        const existingPolicy = await PolicyInfo.findOne({ policyNumber });
        const startDate = policyStartDate ? new Date(policyStartDate.trim()) : undefined;
 const endDate = policyEndDate ? new Date(policyEndDate.trim()) : undefined;

 console.log("Saving policy with dates:", startDate, endDate);
        // if (!existingPolicy) {
          await PolicyInfo.create({
            policyNumber,
          policyStartDate: startDate,
      policyEndDate: endDate,
            policyCategoryId: categoryId,
            companyId: carrierId,
            userId
          });
          created.policies++;
        
      } else {
        skippedPolicies.push({
          row,
          reason: 'Missing one of: policyNumber, categoryId, carrierId, userId'
        });
      }
    }

    parentPort.postMessage({ 
      message: 'Upload complete', 
      created,
      skipped: skippedPolicies.length,
      skippedDetails: skippedPolicies.slice(0, 5) // only show first 5 skipped for performance
    });
    process.exit(0);
  } catch (err) {
    parentPort.postMessage({ error: err.message });
    process.exit(1);
  }
})();
