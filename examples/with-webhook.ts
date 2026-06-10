/**
 * Usage example with Easy Payment webhook handler
 */

import { EmailNotifier, type PaymentData } from '../src';
import type { IncomingMessage, ServerResponse } from 'http';

// Initialize the email notifier (singleton)
const notifier = new EmailNotifier({
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    user: process.env.SMTP_USER || 'your-email@gmail.com',
    pass: process.env.SMTP_PASS || 'your-app-password',
  },
  fromEmail: process.env.FROM_EMAIL || 'payments@yourstore.com',
  fromName: process.env.FROM_NAME || 'My Store',
  maxRetries: 3,
  retryDelay: 1000,
});

// Easy Payment API base URL
const EASY_PAYMENT_API = process.env.EASY_PAYMENT_API || 'https://api.easypayment.com';

/**
 * Verify a payment with Easy Payment Gateway
 */
async function verifyPayment(trxId: string): Promise<{ status: string; data?: PaymentData }> {
  const response = await fetch(`${EASY_PAYMENT_API}/api/pay/verify/${trxId}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${process.env.EASY_PAYMENT_API_KEY}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Payment verification failed: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Handle Easy Payment webhook
 */
async function handleWebhook(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  let body = '';
  req.on('data', (chunk) => { body += chunk; });
  req.on('end', async () => {
    try {
      const webhookData = JSON.parse(body);

      // Verify the payment with Easy Payment API
      const verification = await verifyPayment(webhookData.trxId);

      if (!verification.data) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Payment not found' }));
        return;
      }

      const paymentData: PaymentData = {
        transactionId: verification.data.transactionId || webhookData.trxId,
        amount: verification.data.amount || webhookData.amount,
        currency: verification.data.currency || 'BDT',
        customerName: verification.data.customerName || webhookData.customer_name,
        customerEmail: verification.data.customerEmail || webhookData.customer_email,
        paymentMethod: verification.data.paymentMethod || webhookData.payment_type,
        paymentDate: new Date().toISOString(),
        orderId: verification.data.orderId || webhookData.order_id,
        merchantName: process.env.MERCHANT_NAME || 'My Store',
        supportEmail: process.env.SUPPORT_EMAIL || 'support@mystore.com',
        websiteUrl: process.env.WEBSITE_URL || 'https://mystore.com',
      };

      // Send appropriate email based on payment status
      let emailResult;

      switch (verification.status) {
        case 'success':
          emailResult = await notifier.sendPaymentSuccess(paymentData);
          console.log(`✅ Success email sent for ${paymentData.transactionId}`);
          break;

        case 'failed':
          emailResult = await notifier.sendPaymentFailure({
            ...paymentData,
            failureReason: webhookData.failure_reason || 'Payment was declined',
          });
          console.log(`✅ Failure email sent for ${paymentData.transactionId}`);
          break;

        case 'pending':
          emailResult = await notifier.sendPaymentPending(paymentData);
          console.log(`✅ Pending email sent for ${paymentData.transactionId}`);
          break;

        case 'refunded':
          emailResult = await notifier.sendRefundNotification({
            ...paymentData,
            refundAmount: webhookData.refund_amount || paymentData.amount,
            refundReference: webhookData.refund_reference,
          });
          console.log(`✅ Refund email sent for ${paymentData.transactionId}`);
          break;

        default:
          console.warn(`⚠️ Unknown payment status: ${verification.status}`);
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ received: true, emailSent: emailResult?.success }));
    } catch (error) {
      console.error('Webhook error:', error);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Internal server error' }));
    }
  });
}

/**
 * Create a payment and send notification
 */
async function createPaymentAndNotify(): Promise<void> {
  // Step 1: Create payment via Easy Payment API
  const createResponse = await fetch(`${EASY_PAYMENT_API}/api/pay/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.EASY_PAYMENT_API_KEY}`,
    },
    body: JSON.stringify({
      amount: 2500.00,
      currency: 'BDT',
      customer_name: 'Karim Hossain',
      customer_email: 'karim@example.com',
      order_id: 'ORD-2024-002',
      payment_type: 'nagad',
      description: 'Electronics Purchase',
    }),
  });

  const paymentResponse = await createResponse.json();
  console.log('Payment created:', paymentResponse);

  // Step 2: Verify the payment
  if (paymentResponse.trxId) {
    const verification = await verifyPayment(paymentResponse.trxId);

    // Step 3: Send notification based on status
    if (verification.status === 'success') {
      await notifier.sendPaymentSuccess({
        transactionId: paymentResponse.trxId,
        amount: 2500.00,
        currency: 'BDT',
        customerName: 'Karim Hossain',
        customerEmail: 'karim@example.com',
        paymentMethod: 'Nagad',
        paymentDate: new Date().toISOString(),
        orderId: 'ORD-2024-002',
        itemDescription: 'Electronics Purchase',
      });
      console.log('✅ Notification sent');
    }
  }
}

// Export for use as module
export { handleWebhook, createPaymentAndNotify, verifyPayment };

// Run example if called directly
if (require.main === module) {
  createPaymentAndNotify()
    .then(() => console.log('Done'))
    .catch(console.error)
    .finally(() => notifier.close());
}
