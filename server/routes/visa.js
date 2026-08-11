/**
 * Visa application routes
 * POST /api/visa-applications
 * GET  /api/visa-applications
 */
'use strict';

const express = require('express');
const router = express.Router();
const { getStore } = require('../store');

router.post('/', async (req, res, next) => {
  try {
    const {
      fullName, email, phone, nationality, passportNumber,
      destinationCountry, visaType, preferredDate, message
    } = req.body || {};

    const required = ['fullName', 'email', 'phone', 'nationality', 'passportNumber', 'destinationCountry', 'visaType'];
    for (const field of required) {
      if (!req.body[field]) {
        return res.status(400).json({ error: `Missing required field: ${field}` });
      }
    }
    if (!/^[^\s@.][^\s@]*@[^\s@.][^\s@]*\.[^\s@.]{2,}$/.test(String(email))) {
      return res.status(400).json({ error: 'Invalid email address' });
    }

    const store = await getStore();
    if (typeof store.createVisaApplication !== 'function') {
      return res.status(500).json({ error: 'Visa application store not available' });
    }

    const application = await store.createVisaApplication({
      fullName,
      email,
      phone,
      nationality,
      passportNumber,
      destinationCountry,
      visaType,
      preferredDate: preferredDate || '',
      message: message || ''
    });

    res.status(201).json({ message: 'Visa application submitted successfully.', application });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const store = await getStore();
    if (typeof store.listVisaApplications !== 'function') {
      return res.status(500).json({ error: 'Visa application store not available' });
    }
    const applications = await store.listVisaApplications();
    res.json({ applications });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
