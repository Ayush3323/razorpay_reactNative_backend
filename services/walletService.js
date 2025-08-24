const admin = require('firebase-admin');

// Initialize Firebase Admin if not already initialized
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    }),
    databaseURL: process.env.FIREBASE_DATABASE_URL
  });
}

const db = admin.firestore();

/**
 * Update user wallet balance via webhook
 * Uses the same logic as frontend walletUtils
 * @param {Object} transactionData - Transaction details
 * @returns {Promise<Object>} - Updated wallet data
 */
const updateUserWallet = async (transactionData) => {
  const { userId, amount, orderId, paymentId, paymentGateway = 'razorpay' } = transactionData;
  
  try {
    console.log('Updating wallet balance for user:', userId, 'amount:', amount);
    
    // Use Firestore transaction to ensure data consistency (same as frontend)
    const result = await db.runTransaction(async (transaction) => {
      // Get current user document
      const userRef = db.collection('users').doc(userId);
      const userDoc = await transaction.get(userRef);
      
      if (!userDoc.exists) {
        throw new Error('User not found');
      }
      
      const userData = userDoc.data();
      
      // Handle wallet field data type (same logic as frontend)
      let currentBalance = 0;
      
      if (userData.wallet !== undefined && userData.wallet !== null) {
        // Convert to number and handle string values
        currentBalance = parseFloat(userData.wallet) || 0;
        console.log('Current wallet balance (converted):', currentBalance);
      } else {
        // Wallet field is missing - initialize to 0
        currentBalance = 0;
        console.log('Wallet field missing, initializing to 0');
      }
      
      // Ensure amount is a number
      const numericAmount = parseFloat(amount) || 0;
      const newBalance = currentBalance + numericAmount;
      
      console.log('Wallet calculation:', {
        currentBalance,
        numericAmount,
        newBalance
      });
      
      // Update user's wallet balance atomically - STORE AS NUMBER
      transaction.update(userRef, {
        wallet: newBalance, // Store as number, not string
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      
      return {
        previousBalance: currentBalance,
        newBalance: newBalance,
        amountAdded: numericAmount
      };
    });

    // Save transaction record (outside transaction to avoid conflicts)
    const transactionDocData = {
      userId: userId,
      type: 'wallet_topup',
      amount: amount * 100,
      paymentGateway: paymentGateway,
      status: 'success',
      previousBalance: result.previousBalance,
      newBalance: result.newBalance,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      description: `Wallet top-up via ${paymentGateway}`,
      // Razorpay specific fields
      orderId: orderId,
      paymentId: paymentId,
      source: 'webhook'
    };

    // Filter out undefined values from transaction data
    const cleanTransactionData = Object.fromEntries(
      Object.entries(transactionDocData).filter(([_, value]) => value !== undefined && value !== null)
    );

    // Add to transactions collection
    const transactionRef = await db.collection('transactions').add(cleanTransactionData);
    
    console.log('Transaction saved with ID:', transactionRef.id);

    // Also save to wallet_topups collection for specific tracking
    const topupData = {
      userId: userId,
      amount: amount * 100,
      paymentGateway: paymentGateway,
      status: 'success',
      previousBalance: result.previousBalance,
      newBalance: result.newBalance,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      transactionId: transactionRef.id,
      orderId: orderId,
      paymentId: paymentId,
      source: 'webhook'
    };

    // Filter out undefined values from topup data
    const cleanTopupData = Object.fromEntries(
      Object.entries(topupData).filter(([_, value]) => value !== undefined && value !== null)
    );

    const topupRef = await db.collection('wallet_topups').add(cleanTopupData);
    
    console.log('Wallet top-up record saved with ID:', topupRef.id);

    return {
      success: true,
      previousBalance: result.previousBalance,
      newBalance: result.newBalance,
      amountAdded: result.amountAdded,
      transactionId: transactionRef.id,
      topupId: topupRef.id
    };
    
  } catch (error) {
    console.error('Error updating wallet balance:', error);
    throw error;
  }
};

/**
 * Get user wallet balance
 * @param {string} userId - User ID
 * @returns {Promise<number>} - Current wallet balance
 */
const getUserWalletBalance = async (userId) => {
  try {
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();
    
    if (!userDoc.exists) {
      throw new Error('User not found');
    }
    
    const userData = userDoc.data();
    return parseFloat(userData.wallet) || 0;
  } catch (error) {
    console.error('Error getting wallet balance:', error);
    throw error;
  }
};

module.exports = {
  updateUserWallet,
  getUserWalletBalance
};
