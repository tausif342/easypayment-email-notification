/**
 * @easypayment/email-notification
 * Main entry point - exports all public APIs
 */

export { EmailNotifier } from './EmailNotifier';
export { TemplateEngine } from './services/TemplateEngine';
export { SMTPService } from './services/SMTPService';
export type {
  EmailConfig,
  EmailPayload,
  PaymentData,
  SmtpConfig,
  EmailResult,
  EmailAttachment,
  TemplateData,
} from './types';
