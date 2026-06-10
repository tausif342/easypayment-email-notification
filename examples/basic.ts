/**
 * Basic usage example for @easypayment/email-notification
 */

import { EmailNotifier, type PaymentData } from '../src';

async function main() {
  // Initialize the email notifier
  const notifier = new EmailNotifier({
    smtp: {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false,
      user: process.env.SMTP_USER || 'your-email@gmail.com',
      pass: process.env.SMTP_PASS || 'your-app-password',
      poolSize: 5,
    },
    fromEmail: 'payments@yourstore.com',
    fromName: 'My Store',
    replyTo: 'support@yourstore.com',
    debug: true,
    maxRetries: 3,
  });

  try {
    // Verify connection before sending
    const isValid = await notifier.verifyConnection();
    console.log('SMTP Connection:', isValid ? '✅ Valid' : '❌ Invalid');

    // Send payment success email
    const paymentData: PaymentData = {
      transactionId: 'EP_TXN_20240115_001',
      amount: 1500.00,
      currency: 'BDT',
      customerName: 'Rahim Ahmed',
      customerEmail: 'rahim@example.com',
      paymentMethod: 'bKash',
      paymentDate: new Date().toISOString(),
      orderId: 'ORD-2024-001',
      itemDescription: 'Premium Subscription - 1 Year',
      merchantName: 'My Store',
      supportEmail: 'support@mystore.com',
      supportPhone: '+880 1234-567890',
      websiteUrl: 'https://mystore.com',
      brandColor: '#16a34a',
    };

    const result = await notifier.sendPaymentSuccess(paymentData);
    console.log('Success email:', result.success ? '✅ Sent' : '❌ Failed', result);

    // Send payment failure email
    const failureData: PaymentData = {
      ...paymentData,
      transactionId: 'EP_TXN_20240115_002',
      failureReason: 'Insufficient balance in bKash account',
    };

    const failureResult = await notifier.sendPaymentFailure(failureData);
    console.log('Failure email:', failureResult.success ? '✅ Sent' : '❌ Failed');

    // Send OTP email
    const otpResult = await notifier.sendCustomEmail({
      to: 'rahim@example.com',
      subject: 'Your Verification Code',
      html: `<p>Your OTP is: <strong>123456</strong></p>`,
    });
    console.log('Custom email:', otpResult.success ? '✅ Sent' : '❌ Failed');

  } catch (error) {
    console.error('Error:', error);
  } finally {
    // Always close connections
    await notifier.close();
  }
}

main();
