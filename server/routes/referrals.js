'use strict';

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();
const { getStore } = require('../store');

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'PASCAL-';
  for (let i = 0; i < 4; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

router.post('/generate', async (req, res, next) => {
  try {
    const { agentId, agentName } = req.body || {};
    if (!agentId) {
      return res.status(400).json({ error: 'agentId is required.' });
    }

    const store = await getStore();
    let code = makeCode();
    while ((await store.getReferralCode(code))) {
      code = makeCode();
    }

    const record = await store.createReferralCode({ agentId, agentName, code });
    res.status(201).json({ message: 'Referral code generated.', code: record });
  } catch (err) {
    next(err);
  }
});

router.get('/validate/:code', async (req, res, next) => {
  try {
    const store = await getStore();
    const code = await store.getReferralCode(req.params.code);
    if (!code) {
      return res.status(404).json({ valid: false, message: 'Referral code is invalid or inactive.' });
    }
    res.json({ valid: true, code });
  } catch (err) {
    next(err);
  }
});

router.post('/apply', async (req, res, next) => {
  try {
    const { code, referredUserEmail, agentId, status } = req.body || {};
    if (!code || !referredUserEmail) {
      return res.status(400).json({ error: 'Referral code and referred user email are required.' });
    }

    const store = await getStore();
    const referral = await store.getReferralCode(code);
    if (!referral) {
      return res.status(404).json({ error: 'Referral code is invalid.' });
    }

    const record = await store.createReferralUsage({
      codeId: referral.id,
      agentId: referral.agentId || agentId,
      referredUserEmail,
      status: status || 'USED',
      rewardStatus: 'PENDING'
    });

    res.status(201).json({ message: 'Referral applied successfully.', usage: record });
  } catch (err) {
    next(err);
  }
});

router.get('/stats', async (req, res, next) => {
  try {
    const { agentId } = req.query || {};
    if (!agentId) {
      return res.status(400).json({ error: 'agentId is required.' });
    }
    const store = await getStore();
    const stats = await store.getReferralStatsForAgent(agentId);
    res.json({ stats });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
