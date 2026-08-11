/**
 * Quick applications routes
 * POST /api/quick-applications
 * GET  /api/quick-applications
 */
'use strict';

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

const applications = [];

router.post('/', (req, res) => {
  const { name, email, countryInterest, message } = req.body || {};
  if (!name || !email || !countryInterest) {
    return res.status(400).json({ error: 'Missing required fields: name, email, countryInterest' });
  }
  if (!/^[^\s@.][^\s@]*@[^\s@.][^\s@]*\.[^\s@.]{2,}$/.test(String(email))) {
    return res.status(400).json({ error: 'Invalid email address' });
  }
  const application = {
    id: uuidv4(),
    name,
    email,
    countryInterest,
    message: message || '',
    status: 'RECEIVED',
    createdAt: new Date().toISOString()
  };
  applications.push(application);
  res.status(201).json({ message: 'Quick application received successfully.', application });
});

router.get('/', (req, res) => {
  res.json({ applications });
});

module.exports = router;
