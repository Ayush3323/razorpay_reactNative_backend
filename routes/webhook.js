const express = require('express');
const router = express.Router();

const { validateWebhookSignature } = require('../middleware/webhookValidation.js');
const { handleRazorpayWebhook } = require('../controllers/webhookController');

// Test route to verify webhook endpoint is accessible
router.get('/test', (req, res) => {
  res.status(200).json({ 
    message: 'Webhook endpoint is working!',
    timestamp: new Date().toISOString(),
    endpoint: '/api/webhook/razorpay'
  });
});

// Root webhook test route
router.get('/', (req, res) => {
  res.status(200).json({ 
    message: 'Webhook service is running',
    timestamp: new Date().toISOString(),
    availableEndpoints: ['/api/webhook/razorpay', '/api/webhook/test']
  });
});

router.post('/razorpay', validateWebhookSignature, handleRazorpayWebhook);

module.exports = router;