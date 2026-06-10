/**
 * @easypayment/email-notification
 * Template Engine service using Handlebars
 */

import Handlebars from 'handlebars';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import type { TemplateData } from '../types';

// Register built-in Handlebars helpers
Handlebars.registerHelper('formatCurrency', function (amount: number, currency: string): string {
  const symbols: Record<string, string> = {
    BDT: '৳',
    USD: '$',
    EUR: '€',
    GBP: '£',
    INR: '₹',
  };
  const symbol = symbols[currency] || currency;
  return `${symbol}${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
});

Handlebars.registerHelper('formatDate', function (date: string, format?: string): string {
  const d = new Date(date);
  if (isNaN(d.getTime())) return date;
  if (format === 'short') {
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }
  if (format === 'time') {
    return d.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return d.toLocaleString('en-US');
});

Handlebars.registerHelper('eq', function (a: unknown, b: unknown): boolean {
  return a === b;
});

Handlebars.registerHelper('uppercase', function (str: string): string {
  return typeof str === 'string' ? str.toUpperCase() : str;
});

Handlebars.registerHelper('lowercase', function (str: string): string {
  return typeof str === 'string' ? str.toLowerCase() : str;
});

export class TemplateEngine {
  private templateCache: Map<string, Handlebars.TemplateDelegate> = new Map();
  private templatesDir: string;

  constructor(templatesDir?: string) {
    // Default to built-in templates
    this.templatesDir = templatesDir || join(__dirname, 'templates');
  }

  /**
   * Load and compile a template file
   */
  private loadTemplate(templateName: string): Handlebars.TemplateDelegate {
    // Check cache first
    if (this.templateCache.has(templateName)) {
      return this.templateCache.get(templateName)!;
    }

    const templatePath = join(this.templatesDir, `${templateName}.html`);

    if (!existsSync(templatePath)) {
      throw new Error(`Template file not found: ${templatePath}`);
    }

    const templateSource = readFileSync(templatePath, 'utf-8');
    const compiledTemplate = Handlebars.compile(templateSource);

    // Cache the compiled template
    this.templateCache.set(templateName, compiledTemplate);

    return compiledTemplate;
  }

  /**
   * Render a template with the given data
   */
  render(templateName: string, data: TemplateData): string {
    const template = this.loadTemplate(templateName);
    return template(data);
  }

  /**
   * Render a raw Handlebars string with data
   */
  renderString(templateString: string, data: TemplateData): string {
    const template = Handlebars.compile(templateString);
    return template(data);
  }

  /**
   * Register a custom Handlebars helper
   */
  registerHelper(name: string, helper: Handlebars.HelperDelegate): void {
    Handlebars.registerHelper(name, helper);
  }

  /**
   * Register a partial template
   */
  registerPartial(name: string, partial: string): void {
    Handlebars.registerPartial(name, partial);
  }

  /**
   * Clear the template cache
   */
  clearCache(): void {
    this.templateCache.clear();
  }

  /**
   * Pre-compile all built-in templates
   */
  preloadTemplates(): void {
    const templates = ['success', 'failure', 'pending', 'refund', 'otp'];
    for (const name of templates) {
      try {
        this.loadTemplate(name);
      } catch {
        // Template may not exist in custom directory, skip silently
      }
    }
  }
}
