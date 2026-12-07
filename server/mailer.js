'use strict';

const nodemailer = require('nodemailer');

function isEmailConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS &&
    process.env.NOTIFY_EMAIL
  );
}

let cachedTransporter = null;

function getTransporter() {
  if (!isEmailConfigured()) return null;
  if (cachedTransporter) return cachedTransporter;
  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
  return cachedTransporter;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendNotificationEmail({ type, details }) {
  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, configured: false };
  }

  const submittedAt = new Date().toISOString();
  const rows = Object.entries(details)
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;font-weight:bold;vertical-align:top;">${escapeHtml(k)}</td><td style="padding:6px 0;">${escapeHtml(v)}</td></tr>`)
    .join('');

  const textLines = Object.entries(details)
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: process.env.NOTIFY_EMAIL,
    subject: `[Portfolio ${type}] New submission from ${details.Name || details.Email || 'Visitor'}`,
    text: `Submission Type: ${type}\nSubmitted At: ${submittedAt}\n\n${textLines}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;color:#18191b;">
        <h2 style="margin-bottom:8px;">New ${escapeHtml(type)} Submission</h2>
        <p style="color:#555;font-size:13px;margin-top:0;">Submitted at: ${escapeHtml(submittedAt)}</p>
        <table style="border-collapse:collapse;width:100%;font-size:14px;">${rows}</table>
      </div>
    `
  });

  return { sent: true, configured: true };
}

module.exports = {
  isEmailConfigured,
  sendNotificationEmail
};
