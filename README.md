# @easypayment/email-notification

> 📧 Email notification package for [Easy Payment Gateway](https://easypayment.com) — Send beautiful, customizable payment emails with Handlebars templates, SMTP connection pooling, and retry logic.

[![npm version](https://img.shields.io/npm/v/@easypayment/email-notification.svg)](https://www.npmjs.com/package/@easypayment/email-notification)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Features

- ✅ **Pre-built Templates** — Success, failure, pending, refund, and OTP email templates
- 🎨 **Handlebars Engine** — Full customization with built-in helpers (`formatCurrency`, `formatDate`, etc.)
- 🔄 **Retry Logic** — Automatic exponential backoff retry on transient failures
- 🏊 **Connection Pooling** — Efficient SMTP connection pooling for high-throughput
- 📱 **Responsive Design** — All templates are mobile-friendly and responsive
- 🔌 **Easy Payment Integration** — First-class support for Easy Payment webhooks
- 🔒 **TypeScript** — Full type safety with comprehensive interfaces
- 🌍 **Multi-Currency** — Built-in currency formatting (BDT, USD, EUR, GBP, INR)

## Installation

```bash
npm install @easypayment/email-notification
# or
yarn add @easypayment/email-notification
# or
bun add @easypayment/email-notification
```

## Quick Start

```typescript
import { EmailNotifier } from '@easypayment/email-notification';

const notifier = new EmailNotifier({
  smtp: {
    host: 'smtp.gmail.com',
    port: 587,
    user: 'your-email@gmail.com',
    pass: 'your-app-password',
  },
  fromEmail: 'payments@yourstore.com',
  fromName: 'My Store',
});

// Send payment success email
await notifier.sendPaymentSuccess({
  transactionId: 'EP_TXN_20240115_001',
  amount: 1500.00,
  currency: 'BDT',
  customerName: 'Rahim Ahmed',
  customerEmail: 'rahim@example.com',
  paymentMethod: 'bKash',
  paymentDate: new Date().toISOString(),
  orderId: 'ORD-2024-001',
});
```

## SMTP Setup

### Gmail

1. Enable 2-Step Verification on your Google Account
2. Generate an [App Password](https://myaccount.google.com/apppasswords)
3. Use the app password as `pass`

```typescript
const notifier = new EmailNotifier({
  smtp: {
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    user: 'your-email@gmail.com',
    pass: 'xxxx xxxx xxxx xxxx', // 16-digit app password
  },
  fromEmail: 'your-email@gmail.com',
});
```

### Outlook / Office 365

```typescript
const notifier = new EmailNotifier({
  smtp: {
    host: 'smtp.office365.com',
    port: 587,
    secure: false,
    user: 'your-email@outlook.com',
    pass: 'your-password',
    tls: { ciphers: 'SSLv3' },
  },
  fromEmail: 'your-email@outlook.com',
});
```

### Custom SMTP / Amazon SES / Mailgun

```typescript
const notifier = new EmailNotifier({
  smtp: {
    host: 'email-smtp.us-east-1.amazonaws.com',
    port: 465,
    secure: true,
    user: 'YOUR_SES_USERNAME',
    pass: 'YOUR_SES_PASSWORD',
    poolSize: 10,
    connectionTimeout: 30000,
  },
  fromEmail: 'noreply@yourdomain.com',
  fromName: 'My Store',
});
```

### Environment Variables

You can configure SMTP via environment variables for security:

```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
FROM_EMAIL=payments@yourstore.com
FROM_NAME=My Store
```

```typescript
const notifier = new EmailNotifier({
  smtp: {
    host: process.env.SMTP_HOST!,
    port: parseInt(process.env.SMTP_PORT || '587'),
    user: process.env.SMTP_USER!,
    pass: process.env.SMTP_PASS!,
  },
  fromEmail: process.env.FROM_EMAIL!,
  fromName: process.env.FROM_NAME,
});
```

## API Reference

### `EmailNotifier`

Main class for sending payment notification emails.

#### Constructor

```typescript
new EmailNotifier(config: EmailConfig)
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `config.smtp` | `SmtpConfig` | SMTP server configuration |
| `config.fromEmail` | `string` | Default sender email |
| `config.fromName` | `string?` | Default sender name |
| `config.replyTo` | `string?` | Reply-to email address |
| `config.templatesDir` | `string?` | Custom templates directory |
| `config.debug` | `boolean?` | Enable debug logging (default: `false`) |
| `config.maxRetries` | `number?` | Max retry attempts (default: `3`) |
| `config.retryDelay` | `number?` | Retry delay in ms (default: `1000`) |

#### Methods

##### `sendPaymentSuccess(data: PaymentData): Promise<EmailResult>`

Send a payment success notification email.

```typescript
const result = await notifier.sendPaymentSuccess({
  transactionId: 'EP_TXN_001',
  amount: 2500.00,
  currency: 'BDT',
  customerName: 'Rahim Ahmed',
  customerEmail: 'rahim@example.com',
  paymentMethod: 'bKash',
  paymentDate: new Date().toISOString(),
  orderId: 'ORD-001',
  itemDescription: 'Premium Plan',
  merchantName: 'My Store',
  supportEmail: 'support@mystore.com',
  websiteUrl: 'https://mystore.com',
  brandColor: '#16a34a',
});
```

##### `sendPaymentFailure(data: PaymentData): Promise<EmailResult>`

Send a payment failure notification email. Include `failureReason` in the data.

```typescript
const result = await notifier.sendPaymentFailure({
  transactionId: 'EP_TXN_002',
  amount: 1500.00,
  currency: 'BDT',
  customerName: 'Rahim Ahmed',
  customerEmail: 'rahim@example.com',
  failureReason: 'Insufficient balance in bKash account',
});
```

##### `sendPaymentPending(data: PaymentData): Promise<EmailResult>`

Send a payment pending notification email.

```typescript
const result = await notifier.sendPaymentPending({
  transactionId: 'EP_TXN_003',
  amount: 3000.00,
  currency: 'BDT',
  customerName: 'Rahim Ahmed',
  customerEmail: 'rahim@example.com',
  paymentMethod: 'Bank Transfer',
});
```

##### `sendRefundNotification(data: PaymentData): Promise<EmailResult>`

Send a refund notification email. Requires `refundAmount` field.

```typescript
const result = await notifier.sendRefundNotification({
  transactionId: 'EP_TXN_001',
  amount: 2500.00,
  currency: 'BDT',
  customerName: 'Rahim Ahmed',
  customerEmail: 'rahim@example.com',
  refundAmount: 2500.00,
  refundReference: 'REF-2024-001',
});
```

##### `sendCustomEmail(payload: EmailPayload): Promise<EmailResult>`

Send a custom email with full control over the payload.

```typescript
const result = await notifier.sendCustomEmail({
  to: 'customer@example.com',
  subject: 'Special Offer!',
  html: '<h1>Hello!</h1><p>Check out our latest deals.</p>',
  text: 'Hello! Check out our latest deals.',
  cc: ['manager@example.com'],
  attachments: [{
    filename: 'invoice.pdf',
    content: pdfBuffer,
    contentType: 'application/pdf',
  }],
});
```

##### `verifyConnection(): Promise<boolean>`

Verify the SMTP connection is working.

```typescript
const isValid = await notifier.verifyConnection();
console.log(isValid ? '✅ Connected' : '❌ Connection failed');
```

##### `close(): Promise<void>`

Close all SMTP connections. Call this when shutting down your application.

```typescript
await notifier.close();
```

## Template Customization

### Using Custom Templates

Create your own HTML templates with Handlebars syntax:

```typescript
const notifier = new EmailNotifier({
  smtp: { /* ... */ },
  fromEmail: 'payments@mystore.com',
  templatesDir: './my-templates', // Path to your custom templates
});
```

Your custom template directory should contain:

```
my-templates/
├── success.html
├── failure.html
├── pending.html
├── refund.html
└── otp.html
```

### Available Handlebars Helpers

| Helper | Usage | Description |
|--------|-------|-------------|
| `formatCurrency` | `{{formatCurrency amount currency}}` | Format amount with currency symbol |
| `formatDate` | `{{formatDate date "time"}}` | Format date ("short" or "time") |
| `eq` | `{{#eq status "success"}}` | Equality comparison |
| `uppercase` | `{{uppercase name}}` | Convert to uppercase |
| `lowercase` | `{{lowercase name}}` | Convert to lowercase |

### Registering Custom Helpers

```typescript
const engine = notifier.getTemplateEngine();

engine.registerHelper('discount', function (amount: number, percent: number) {
  return (amount * percent / 100).toFixed(2);
});

// Use in templates: {{discount amount 10}}
```

### Template Variables

All templates receive the `PaymentData` object plus these defaults:

| Variable | Default | Description |
|----------|---------|-------------|
| `brandColor` | `#16a34a` | Primary brand color |
| `merchantName` | `Easy Payment` | Business name |
| `otpExpiryMinutes` | `5` | OTP expiry time |
| `supportEmail` | `support@easypayment.com` | Support email |
| `websiteUrl` | `https://easypayment.com` | Website URL |

## Easy Payment Webhook Integration

```typescript
import { EmailNotifier, type PaymentData } from '@easypayment/email-notification';

const notifier = new EmailNotifier({
  smtp: {
    host: process.env.SMTP_HOST!,
    port: 587,
    user: process.env.SMTP_USER!,
    pass: process.env.SMTP_PASS!,
  },
  fromEmail: process.env.FROM_EMAIL!,
});

// Express.js webhook handler
app.post('/webhook/easypayment', async (req, res) => {
  const { trxId, status } = req.body;

  // Verify with Easy Payment API
  const verification = await fetch(
    `https://api.easypayment.com/api/pay/verify/${trxId}`,
    { headers: { Authorization: `Bearer ${process.env.API_KEY}` } }
  );
  const { data } = await verification.json();

  const paymentData: PaymentData = {
    transactionId: trxId,
    amount: data.amount,
    currency: data.currency,
    customerName: data.customer_name,
    customerEmail: data.customer_email,
  };

  switch (status) {
    case 'success': await notifier.sendPaymentSuccess(paymentData); break;
    case 'failed': await notifier.sendPaymentFailure(paymentData); break;
    case 'pending': await notifier.sendPaymentPending(paymentData); break;
    case 'refunded': await notifier.sendRefundNotification(paymentData); break;
  }

  res.json({ received: true });
});
```

## TypeScript Interfaces

```typescript
interface SmtpConfig {
  host: string;
  port?: number;
  secure?: boolean;
  user: string;
  pass: string;
  poolSize?: number;
  connectionTimeout?: number;
  tls?: { rejectUnauthorized?: boolean; ciphers?: string };
}

interface EmailConfig {
  smtp: SmtpConfig;
  fromEmail: string;
  fromName?: string;
  replyTo?: string;
  templatesDir?: string;
  debug?: boolean;
  maxRetries?: number;
  retryDelay?: number;
}

interface PaymentData {
  transactionId: string;
  amount: number;
  currency: string;
  customerName: string;
  customerEmail: string;
  paymentMethod?: string;
  paymentDate?: string;
  orderId?: string;
  itemDescription?: string;
  merchantName?: string;
  failureReason?: string;
  refundAmount?: number;
  refundReference?: string;
  otpCode?: string;
  otpExpiryMinutes?: number;
  supportEmail?: string;
  supportPhone?: string;
  websiteUrl?: string;
  logoUrl?: string;
  brandColor?: string;
  customData?: Record<string, unknown>;
}

interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  retryCount?: number;
}
```

## License

MIT © [Easy Payment](https://easypayment.com)
