const crypto = require('crypto');

const validateWebhookSignature = (req, res, next) => {
  try {
    const webhookSignature = req.headers['x-razorpay-signature'];
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'razorpay123';
    
    if (!webhookSignature) {
      console.log('Missing webhook signature');
      return res.status(400).json({ error: 'Missing webhook signature' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (webhookSignature !== expectedSignature) {
      console.log('Invalid webhook signature');
      return res.status(400).json({ error: 'Invalid signature' });
    }

    console.log('Webhook signature validated successfully');
    next();
  } catch (error) {
    console.error('Webhook validation error:', error.message);
    res.status(500).json({ error: 'Webhook validation failed' });
  }
};

module.exports = { validateWebhookSignature };