const { updateUserWallet } = require('../services/walletService');

const handleRazorpayWebhook = async (req, res) => {
    try {
        const { event, payload } = req.body;
        
        console.log('Webhook received:', { event, paymentId: payload?.payment?.entity?.id });
        
        switch (event) {
            case 'payment.captured':
                await handlePaymentCaptured(payload.payment.entity);
                break;
            case 'payment.failed':
                await handlePaymentFailed(payload.payment.entity);
                break;
            default:
                console.log('Unknown event received:', { event });
        }
        
        res.status(200).json({ status: 'ok' });
    } catch (error) {
        console.error('Error handling webhook:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

const handlePaymentCaptured = async (payment) => {
    try {
        const { id, order_id, amount, notes } = payment;
        
        // Extract userId from notes (passed from frontend)
        const userId = notes?.customer_id || notes?.userId;

        if (!userId) {
            console.log('User ID not found in payment notes:', notes);
            return;
        }

        console.log('Processing payment captured:', {
            paymentId: id,
            orderId: order_id,
            amount: amount / 100,
            userId
        });

        // Update wallet using the same logic as frontend
        const result = await updateUserWallet({
            userId: userId,
            amount: amount / 100, // Convert paise to rupees
            orderId: order_id,
            paymentId: id,
            paymentGateway: 'razorpay'
        });

        console.log('Payment captured and wallet updated successfully:', {
            userId,
            previousBalance: result.previousBalance,
            newBalance: result.newBalance,
            amountAdded: result.amountAdded
        });



    } catch (error) {
        console.error('Error processing payment captured:', error);
        throw error;
    }
};

const handlePaymentFailed = async (payment) => {
    try {
        const { id, order_id, notes } = payment;
        const userId = notes?.customer_id || notes?.userId;

        if (!userId) {
            console.log('User ID not found in failed payment notes:', notes);
            return;
        }

        console.log('Payment failed:', {
            paymentId: id,
            orderId: order_id,
            userId
        });

        // You can add logic here to handle failed payments
        // For example, send notification to user, log for analytics, etc.

    } catch (error) {
        console.error('Error processing payment failed:', error);
        throw error;
    }
};

module.exports = { handleRazorpayWebhook };