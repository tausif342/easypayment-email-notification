/**
 * @easypayment/email-notification
 * Main EmailNotifier class
 */

import { SMTPService } from './services/SMTPService';
import { TemplateEngine } from './services/TemplateEngine';
import type { EmailConfig, PaymentData, EmailResult, EmailPayload } from './types';

export class EmailNotifier {
  private smtpService: SMTPService;
  private templateEngine: TemplateEngine;
  private config: EmailConfig;

  constructor(config: EmailConfig) {
    this.config = config;

    // Initialize SMTP service with retry and pooling
    this.smtpService = new SMTPService(
      config.smtp,
      config.maxRetries ?? 3,
      config.retryDelay ?? 1000,
      config.debug ?? false
    );

    // Initialize template engine
    this.templateEngine = new TemplateEngine(config.templatesDir);

    // Preload templates for better performance
    try {
      this.templateEngine.preloadTemplates();
    } catch {
      // Custom template directory may not have all templates
    }
  }

  /**
   * Send payment success email
   */
  async sendPaymentSuccess(data: PaymentData): Promise<EmailResult> {
    const templateData = this.buildTemplateData(data);
    const html = this.templateEngine.render('success', templateData);
    const subject = `Payment Successful - ${data.transactionId}`;

    return this.smtpService.send({
      to: data.customerEmail,
      subject,
      html,
      text: this.generatePlainText('success', data),
      replyTo: this.config.replyTo,
    });
  }

  /**
   * Send payment failure email
   */
  async sendPaymentFailure(data: PaymentData): Promise<EmailResult> {
    const templateData = this.buildTemplateData(data);
    const html = this.templateEngine.render('failure', templateData);
    const subject = `Payment Failed - ${data.transactionId}`;

    return this.smtpService.send({
      to: data.customerEmail,
      subject,
      html,
      text: this.generatePlainText('failure', data),
      replyTo: this.config.replyTo,
    });
  }

  /**
   * Send payment pending email
   */
  async sendPaymentPending(data: PaymentData): Promise<EmailResult> {
    const templateData = this.buildTemplateData(data);
    const html = this.templateEngine.render('pending', templateData);
    const subject = `Payment Pending - ${data.transactionId}`;

    return this.smtpService.send({
      to: data.customerEmail,
      subject,
      html,
      text: this.generatePlainText('pending', data),
      replyTo: this.config.replyTo,
    });
  }

  /**
   * Send refund notification email
   */
  async sendRefundNotification(data: PaymentData): Promise<EmailResult> {
    if (!data.refundAmount) {
      throw new Error('refundAmount is required for refund notification emails');
    }

    const templateData = this.buildTemplateData(data);
    const html = this.templateEngine.render('refund', templateData);
    const subject = `Refund Processed - ${data.transactionId}`;

    return this.smtpService.send({
      to: data.customerEmail,
      subject,
      html,
      text: this.generatePlainText('refund', data),
      replyTo: this.config.replyTo,
    });
  }

  /**
   * Send custom email using a custom template or raw HTML
   */
  async sendCustomEmail(payload: EmailPayload): Promise<EmailResult> {
    return this.smtpService.send({
      ...payload,
      replyTo: payload.replyTo || this.config.replyTo,
    });
  }

  /**
   * Send custom template email
   */
  async sendTemplateEmail(
    templateName: string,
    data: Record<string, unknown>,
    to: string | string[],
    subject: string
  ): Promise<EmailResult> {
    const html = this.templateEngine.render(templateName, data);
    return this.smtpService.send({
      to,
      subject,
      html,
      replyTo: this.config.replyTo,
    });
  }

  /**
   * Verify SMTP connection
   */
  async verifyConnection(): Promise<boolean> {
    return this.smtpService.verifyConnection();
  }

  /**
   * Close SMTP connections
   */
  async close(): Promise<void> {
    await this.smtpService.close();
  }

  /**
   * Get the template engine instance for custom helper/partial registration
   */
  getTemplateEngine(): TemplateEngine {
    return this.templateEngine;
  }

  /**
   * Build template data from payment data with defaults
   */
  private buildTemplateData(data: PaymentData): Record<string, unknown> {
    return {
      ...data,
      brandColor: data.brandColor || '#16a34a',
      merchantName: data.merchantName || 'Easy Payment',
      otpExpiryMinutes: data.otpExpiryMinutes || 5,
      supportEmail: data.supportEmail || 'support@easypayment.com',
      websiteUrl: data.websiteUrl || 'https://easypayment.com',
      ...data.customData,
    };
  }

  /**
   * Generate plain text fallback from payment data
   */
  private generatePlainText(type: string, data: PaymentData): string {
    const lines: string[] = [];

    switch (type) {
      case 'success':
        lines.push('Payment Successful');
        lines.push('='.repeat(30));
        lines.push(`Hello ${data.customerName},`);
        lines.push(`Your payment of ${data.currency} ${data.amount} has been successfully processed.`);
        lines.push(`Transaction ID: ${data.transactionId}`);
        if (data.orderId) lines.push(`Order ID: ${data.orderId}`);
        if (data.paymentMethod) lines.push(`Payment Method: ${data.paymentMethod}`);
        break;

      case 'failure':
        lines.push('Payment Failed');
        lines.push('='.repeat(30));
        lines.push(`Hello ${data.customerName},`);
        lines.push(`Your payment of ${data.currency} ${data.amount} could not be processed.`);
        lines.push(`Transaction ID: ${data.transactionId}`);
        if (data.failureReason) lines.push(`Reason: ${data.failureReason}`);
        break;

      case 'pending':
        lines.push('Payment Pending');
        lines.push('='.repeat(30));
        lines.push(`Hello ${data.customerName},`);
        lines.push(`Your payment of ${data.currency} ${data.amount} is currently pending.`);
        lines.push(`Transaction ID: ${data.transactionId}`);
        lines.push('You will be notified once the payment is confirmed.');
        break;

      case 'refund':
        lines.push('Refund Processed');
        lines.push('='.repeat(30));
        lines.push(`Hello ${data.customerName},`);
        lines.push(`A refund of ${data.currency} ${data.refundAmount} has been processed.`);
        lines.push(`Original Transaction ID: ${data.transactionId}`);
        if (data.refundReference) lines.push(`Refund Reference: ${data.refundReference}`);
        lines.push('The refund may take 3-7 business days to appear on your statement.');
        break;
    }

    lines.push('');
    if (data.supportEmail) lines.push(`Support: ${data.supportEmail}`);

    return lines.join('\n');
  }
}
