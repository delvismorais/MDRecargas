import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as nodemailer from 'nodemailer';

// Mock do módulo env ANTES de importar o email
vi.mock('./env', () => ({
  ENV: {
    emailHost: 'smtp.test.com',
    emailPort: 587,
    emailUser: 'test@test.com',
    emailPass: 'password',
    adminEmail: 'admin@test.com',
  },
}));

// Mock do nodemailer
vi.mock('nodemailer', () => ({
  createTransport: vi.fn(),
}));

// Importar depois dos mocks
import { checkEmailService, sendEmail, sendEmailDetailed, sendAdminEmail } from './email';

describe('Email Service', () => {
  let mockTransporter: any;

  beforeEach(() => {
    // Reset mocks before each test
    vi.clearAllMocks();

    // Setup mock transporter
    mockTransporter = {
      sendMail: vi.fn(),
      verify: vi.fn(),
    };

    (nodemailer.createTransport as any).mockReturnValue(mockTransporter);
  });

  describe('sendEmail', () => {
    it('should send email successfully', async () => {
      mockTransporter.sendMail.mockResolvedValue({
        messageId: '<test@example.com>',
      });

      const result = await sendEmail({
        to: 'test@example.com',
        subject: 'Test Subject',
        html: '<p>Test content</p>',
      });

      expect(result).toBe(true);
      expect(mockTransporter.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test content</p>',
        })
      );
    });

    it('should handle multiple recipients', async () => {
      mockTransporter.sendMail.mockResolvedValue({
        messageId: '<test@example.com>',
      });

      const recipients = ['test1@example.com', 'test2@example.com'];
      const result = await sendEmail({
        to: recipients,
        subject: 'Test Subject',
        html: '<p>Test content</p>',
      });

      expect(result).toBe(true);
      expect(mockTransporter.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'test1@example.com, test2@example.com',
        })
      );
    });

    it('should handle email sending errors', async () => {
      mockTransporter.sendMail.mockRejectedValue(
        new Error('SMTP connection failed')
      );

      const result = await sendEmail({
        to: 'test@example.com',
        subject: 'Test Subject',
        html: '<p>Test content</p>',
      });

      expect(result).toBe(false);
    });

    it('should report rejected recipients instead of treating delivery as successful', async () => {
      mockTransporter.sendMail.mockResolvedValue({
        messageId: '<rejected@example.com>',
        accepted: [],
        rejected: ['blocked@example.com'],
      });

      const result = await sendEmailDetailed({
        to: 'blocked@example.com',
        subject: 'Test Subject',
        html: '<p>Test content</p>',
      });

      expect(result).toMatchObject({
        success: false,
        code: 'RECIPIENT_REJECTED',
        rejected: ['blocked@example.com'],
      });
    });

    it('should generate plain text from HTML if text is not provided', async () => {
      mockTransporter.sendMail.mockResolvedValue({
        messageId: '<test@example.com>',
      });

      await sendEmail({
        to: 'test@example.com',
        subject: 'Test Subject',
        html: '<p>Test <b>content</b></p>',
      });

      expect(mockTransporter.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          text: 'Test content',
        })
      );
    });
  });

  describe('checkEmailService', () => {
    it('should provide an actionable message when authentication is rejected', async () => {
      mockTransporter.verify.mockRejectedValue({
        code: 'EAUTH',
        responseCode: 535,
        response: 'Authentication failed',
      });

      const result = await checkEmailService();

      expect(result.success).toBe(false);
      expect(result.code).toBe('EAUTH');
      expect(result.error).toContain('EMAIL_USER');
    });
  });

  describe('sendAdminEmail', () => {
    it('should send email to admin with [ADMIN] prefix', async () => {
      mockTransporter.sendMail.mockResolvedValue({
        messageId: '<admin@example.com>',
      });

      const result = await sendAdminEmail({
        subject: 'Test Admin Email',
        html: '<p>Admin content</p>',
      });

      expect(result).toBe(true);
      expect(mockTransporter.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: '[ADMIN] Test Admin Email',
          to: 'admin@test.com',
        })
      );
    });
  });
});
