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
import { sendEmail, sendAdminEmail } from './email';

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
