/**
 * @easypayment/email-notification
 * TypeScript interfaces for the Email Notification package
 */

export interface SmtpConfig {
  /** SMTP server host */
  host: string;
  /** SMTP server port (default: 587) */
  port?: number;
  /** Whether to use secure connection (default: false for port 587, true for port 465) */
  secure?: boolean;
  /** SMTP authentication username */
  user: string;
  /** SMTP authentication password or app-specific password */
  pass: string;
  /** Connection pool size (default: 5) */
  poolSize?: number;
  /** Connection timeout in milliseconds (default: 30000) */
  connectionTimeout?: number;
  /** TLS options */
  tls?: {
    rejectUnauthorized?: boolean;
    ciphers?: string;
  };
}

export interface EmailConfig {
  /** SMTP configuration */
  smtp: SmtpConfig;
  /** Default "from" email address */
  fromEmail: string;
  /** Default "from" display name */
  fromName?: string;
  /** Default reply-to email address */
  replyTo?: string;
  /** Custom templates directory path (overrides built-in templates) */
  templatesDir?: string;
  /** Whether to enable debug logging (default: false) */
  debug?: boolean;
  /** Maximum retry attempts (default: 3) */
  maxRetries?: number;
  /** Retry delay in milliseconds (default: 1000) */
  retryDelay?: number;
}

export interface PaymentData {
  /** Transaction ID from Easy Payment */
  transactionId: string;
  /** Payment amount */
  amount: number;
  /** Currency code (e.g., BDT, USD) */
  currency: string;
  /** Customer name */
  customerName: string;
  /** Customer email */
  customerEmail: string;
  /** Payment method used */
  paymentMethod?: string;
  /** Payment date/time */
  paymentDate?: string;
  /** Order or invoice number */
  orderId?: string;
  /** Item description */
  itemDescription?: string;
  /** Merchant/business name */
  merchantName?: string;
  /** Failure reason (for failure emails) */
  failureReason?: string;
  /** Refund amount (for refund emails) */
  refundAmount?: number;
  /** Refund reference number */
  refundReference?: string;
  /** OTP code (for OTP emails) */
  otpCode?: string;
  /** OTP expiry in minutes */
  otpExpiryMinutes?: number;
  /** Support email */
  supportEmail?: string;
  /** Support phone */
  supportPhone?: string;
  /** Website URL */
  websiteUrl?: string;
  /** Logo URL */
  logoUrl?: string;
  /** Primary brand color */
  brandColor?: string;
  /** Any additional custom data */
  customData?: Record<string, unknown>;
}

export interface EmailPayload {
  /** Recipient email address(es) */
  to: string | string[];
  /** Email subject */
  subject: string;
  /** HTML body content */
  html: string;
  /** Plain text fallback */
  text?: string;
  /** CC recipients */
  cc?: string | string[];
  /** BCC recipients */
  bcc?: string | string[];
  /** Reply-to address */
  replyTo?: string;
  /** Email headers */
  headers?: Record<string, string>;
  /** Attachments */
  attachments?: EmailAttachment[];
}

export interface EmailAttachment {
  /** File name */
  filename: string;
  /** File content as string, Buffer, or stream */
  content: string | Buffer;
  /** Content type */
  contentType?: string;
  /** Content disposition */
  contentDisposition?: string;
}

export interface EmailResult {
  /** Whether the email was sent successfully */
  success: boolean;
  /** Message ID from the SMTP server */
  messageId?: string;
  /** Error message if failed */
  error?: string;
  /** Number of retry attempts made */
  retryCount?: number;
}

export interface TemplateData {
  [key: string]: unknown;
}
