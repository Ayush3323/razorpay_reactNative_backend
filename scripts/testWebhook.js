/**
 * Script to test webhook delivery
 * This simulates a Razorpay webhook payload
 */

const crypto = require('crypto');
// const fetch = require('node-fetch'); // Add this for Node.js

let fetch;
(async () => {
    fetch = (await import('node-fetch')).default;
})();

require('dotenv').config({ path: './.env' });

async function testWebhook() {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'razorpay123';
    const ngrokUrl = process.env.NGROK_URL || 'https://your-ngrok-url.ngrok.io';
    
    // Simulate payment.captured webhook payload
    const webhookPayload = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_test_' + Date.now(),
            order_id: 'order_test_' + Date.now(),
            amount: 50000, // ₹500 in paise
            currency: 'INR',
            notes: {
              customer_id: 'test_user_123',
              userId: 'test_user_123',
              description: 'Wallet top-up payment'
            },
            status: 'captured',
            created_at: Math.floor(Date.now() / 1000)
          }
        }
      }
    };
    
    // Generate signature
    const signature = crypto
      .createHmac('sha256', webhookSecret)
      .update(JSON.stringify(webhookPayload))
      .digest('hex');
    
    console.log('🧪 Testing webhook delivery...');
    console.log('📡 URL:', `${ngrokUrl}/api/webhook/razorpay`);
    console.log('🔑 Secret:', webhookSecret);
    console.log('📝 Payload:', JSON.stringify(webhookPayload, null, 2));
    console.log('🔐 Signature:', signature);
    
    // Send test webhook
    const response = await fetch(`${ngrokUrl}/api/webhook/razorpay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': signature
      },
      body: JSON.stringify(webhookPayload)
    });
    
    const result = await response.text();
    
    console.log('📤 Response Status:', response.status);
    console.log('📤 Response Body:', result);
    
    if (response.ok) {
      console.log('✅ Webhook test successful!');
    } else {
      console.log('❌ Webhook test failed!');
    }
    
  } catch (error) {
    console.error('❌ Error testing webhook:', error.message);
  }
}

// Run the test
testWebhook();
