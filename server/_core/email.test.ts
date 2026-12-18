import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./env', () => ({
  ENV: {
    emailHost: 'smtp.test.com',
    emailPort: 587,
    emailUser: 'test@test.com',
    emailPass: 'password',
    adminEmail: 'admin@test.com',
  },
}));

import { checkEmailService, normalizeEmailAddress, sendEmail, sendEmailDetailed, sendAdminEmail } from './email';

describe('Email Service (Resend)', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.RESEND_API_KEY = 'test-resend-key';
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('should normalize malformed configured sender values to a valid address', () => {
    expect(normalizeEmailAddress('MD Recargas')).toBe('recargas@morasio.online');
    expect(normalizeEmailAddress('MD Recargas <recargas@morasio.online>')).toBe('recargas@morasio.online');
    expect(normalizeEmailAddress('invalid@')).toBe('recargas@morasio.online');
  });

  it('should send email successfully', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: 'email_123' }) });

    const result = await sendEmail({
      to: 'test@example.com',
      subject: 'Test Subject',
      html: '<p>Test content</p>',
    });

    expect(result).toBe(true);
    const [, request] = fetchMock.mock.calls[0];
    expect(JSON.parse(request.body)).toMatchObject({
      from: 'MD Recargas <recargas@morasio.online>',
      to: ['test@example.com'],
      subject: 'Test Subject',
      html: '<p>Test content</p>',
      text: 'Test content',
    });
  });

  it('should handle multiple recipients', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: 'email_124' }) });

    const result = await sendEmail({
      to: ['test1@example.com', 'test2@example.com'],
      subject: 'Test Subject',
      html: '<p>Test content</p>',
    });

    expect(result).toBe(true);
    const [, request] = fetchMock.mock.calls[0];
    expect(JSON.parse(request.body).to).toEqual(['test1@example.com', 'test2@example.com']);
  });

  it('should handle email sending errors', async () => {
    fetchMock.mockRejectedValue(new Error('Resend connection failed'));

    const result = await sendEmail({
      to: 'test@example.com',
      subject: 'Test Subject',
      html: '<p>Test content</p>',
    });

    expect(result).toBe(false);
  });

  it('should report rejected recipients instead of treating delivery as successful', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ rejected: ['blocked@example.com'] }),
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
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: 'email_125' }) });

    await sendEmail({
      to: 'test@example.com',
      subject: 'Test Subject',
      html: '<p>Test <b>content</b></p>',
    });

    const [, request] = fetchMock.mock.calls[0];
    expect(JSON.parse(request.body).text).toBe('Test content');
  });

  it('should provide an actionable message when authentication is rejected', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Authentication failed' }),
    });

    const result = await checkEmailService();

    expect(result.success).toBe(false);
    expect(result.code).toBe('EAUTH');
    expect(result.error).toContain('RESEND_API_KEY');
  });

  it('should send email to admin with [ADMIN] prefix', async () => {
    process.env.ADMIN_EMAIL = 'admin@test.com';
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: 'email_admin' }) });

    const result = await sendAdminEmail({
      subject: 'Test Admin Email',
      html: '<p>Admin content</p>',
    });

    expect(result).toBe(true);
    const [, request] = fetchMock.mock.calls[0];
    expect(JSON.parse(request.body)).toMatchObject({
      subject: '[ADMIN] Test Admin Email',
      to: ['admin@test.com'],
    });
  });
});
