// scripts/setupWebhook.js

require('dotenv').config();
const Razorpay = require('razorpay');

// ✅ Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// ✅ Backend webhook URL (Ngrok or Production)
const webhookUrl = `${process.env.NGROK_URL}/api/webhook/razorpay`;

// ✅ Webhook secret - manually set here or from .env
const webhookSecret = process.env.WEBHOOK_SECRET || 'razorpay123';

// ✅ Webhook events you want to listen for
const events = [
  'payment.captured',
  'payment.failed'
];

(async () => {
  try {
    console.log(`🔗 Setting up webhook for URL: ${webhookUrl}`);

    // Get all existing webhooks
    const existingWebhooks = await razorpay.webhooks.all();
    console.log(`📋 Existing webhooks: ${existingWebhooks.items.length}`);

    // Check if webhook already exists
    const alreadyExists = existingWebhooks.items.some(w => w.url === webhookUrl);
    if (alreadyExists) {
      console.log('⚠️ Webhook already exists. Delete it from dashboard if you want to re-create.');
      return;
    }

    // Create webhook
    const webhook = await razorpay.webhooks.create({
      url: webhookUrl,
      events: events.reduce((obj, event) => {
        obj[event] = true;
        return obj;
      }, {}),
      secret: webhookSecret
    });

    console.log('✅ Webhook created successfully!');
    console.log(`🆔 Webhook ID: ${webhook.id}`);
    console.log(`🔑 Webhook Secret: ${webhookSecret}`);
    console.log('\n📝 Add this to your .env file:');
    console.log(`RAZORPAY_WEBHOOK_SECRET=${webhookSecret}`);
  } catch (error) {
    console.error('❌ Error setting up webhook:', error);
  }
})();
