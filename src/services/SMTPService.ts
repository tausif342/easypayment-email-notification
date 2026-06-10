/**
 * @easypayment/email-notification
 * SMTP Service for sending emails with connection pooling and retry logic
 */

import nodemailer from 'nodemailer';
import type { Transporter, SendMailOptions } from 'nodemailer';
import type { SmtpConfig, EmailPayload, EmailResult } from '../types';

export class SMTPService {
  private transporter: Transporter | null = null;
  private config: SmtpConfig;
  private maxRetries: number;
  private retryDelay: number;
  private debug: boolean;
  private isConnected: boolean = false;

  constructor(config: SmtpConfig, maxRetries: number = 3, retryDelay: number = 1000, debug: boolean = false) {
    this.config = config;
    this.maxRetries = maxRetries;
    this.retryDelay = retryDelay;
    this.debug = debug;
  }

  /**
   * Initialize the SMTP transporter with connection pooling
   */
  private async getTransporter(): Promise<Transporter> {
    if (this.transporter && this.isConnected) {
      return this.transporter;
    }

    const poolSize = this.config.poolSize || 5;
    const port = this.config.port || 587;
    const secure = this.config.secure !== undefined ? this.config.secure : port === 465;

    this.transporter = nodemailer.createTransport({
      host: this.config.host,
      port,
      secure,
      pool: true,
      maxConnections: poolSize,
      maxMessages: 100,
      rateLimit: poolSize * 2,
      auth: {
        user: this.config.user,
        pass: this.config.pass,
      },
      connectionTimeout: this.config.connectionTimeout || 30000,
      greetingTimeout: this.config.connectionTimeout || 30000,
      socketTimeout: this.config.connectionTimeout || 30000,
      tls: this.config.tls || {
        rejectUnauthorized: false,
      },
      logger: this.debug,
      debug: this.debug,
    });

    // Handle connection events
    this.transporter.on('error', (err) => {
      this.isConnected = false;
      if (this.debug) {
        console.error('[SMTP] Connection error:', err.message);
      }
    });

    this.isConnected = true;
    return this.transporter;
  }

  /**
   * Verify SMTP connection
   */
  async verifyConnection(): Promise<boolean> {
    try {
      const transporter = await this.getTransporter();
      await transporter.verify();
      this.isConnected = true;
      if (this.debug) {
        console.log('[SMTP] Connection verified successfully');
      }
      return true;
    } catch (error) {
      this.isConnected = false;
      const message = error instanceof Error ? error.message : 'Unknown error';
      if (this.debug) {
        console.error('[SMTP] Connection verification failed:', message);
      }
      throw new Error(`SMTP connection failed: ${message}`);
    }
  }

  /**
   * Send an email with retry logic
   */
  async send(payload: EmailPayload): Promise<EmailResult> {
    let lastError: Error | null = null;
    let retryCount = 0;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const transporter = await this.getTransporter();

        const mailOptions: SendMailOptions = {
          from: payload.replyTo || this.config.user,
          to: Array.isArray(payload.to) ? payload.to.join(', ') : payload.to,
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
          cc: payload.cc ? (Array.isArray(payload.cc) ? payload.cc.join(', ') : payload.cc) : undefined,
          bcc: payload.bcc ? (Array.isArray(payload.bcc) ? payload.bcc.join(', ') : payload.bcc) : undefined,
          replyTo: payload.replyTo,
          headers: payload.headers,
          attachments: payload.attachments?.map((att) => ({
            filename: att.filename,
            content: att.content,
            contentType: att.contentType,
            contentDisposition: att.contentDisposition,
          })),
        };

        const result = await transporter.sendMail(mailOptions);

        if (this.debug) {
          console.log(`[SMTP] Email sent successfully: ${result.messageId}`);
        }

        return {
          success: true,
          messageId: result.messageId,
          retryCount: attempt,
        };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        retryCount = attempt;

        if (this.debug) {
          console.warn(`[SMTP] Attempt ${attempt + 1}/${this.maxRetries + 1} failed: ${lastError.message}`);
        }

        // Don't retry on auth errors
        if (lastError.message.includes('Invalid login') || lastError.message.includes('Authentication')) {
          break;
        }

        // Exponential backoff
        if (attempt < this.maxRetries) {
          const delay = this.retryDelay * Math.pow(2, attempt);
          await this.sleep(delay);
        }
      }
    }

    return {
      success: false,
      error: lastError?.message || 'Failed to send email after retries',
      retryCount,
    };
  }

  /**
   * Close the SMTP transporter connection
   */
  async close(): Promise<void> {
    if (this.transporter) {
      this.transporter.close();
      this.transporter = null;
      this.isConnected = false;
    }
  }

  /**
   * Sleep utility for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
