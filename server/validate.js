'use strict';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const ALLOWED_SERVICES = new Set([
  'Website Development',
  'Full Stack Development',
  'UI/UX Design',
  'AI Automation',
  'WhatsApp Automation',
  'AI Agents',
  'Mobile Application Development',
  'Brand Collaboration',
  'Freelance Projects'
]);

const ALLOWED_STATUSES = new Set(['New', 'Contacted', 'Completed']);
const ALLOWED_EVENTS = new Set(['project_view', 'demo_click', 'github_click', 'contact_cta']);

function cleanText(val, maxLen = 2000) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function validateContact(body) {
  if (!body || typeof body !== 'object') return { errors: { form: 'Invalid request body.' } };
  if (cleanText(body.botField || body['bot-field'], 100)) {
    return { spam: true };
  }
  const name = cleanText(body.name, 120);
  const email = cleanText(body.email, 180).toLowerCase();
  const subject = cleanText(body.subject, 160);
  const projectType = cleanText(body.projectType || body.type, 100);
  const message = cleanText(body.message, 4000);

  const errors = {};
  if (name.length < 2) errors.name = 'Enter your name (at least 2 characters).';
  if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
  if (subject.length < 2) errors.subject = 'Enter a subject.';
  if (message.length < 10) errors.message = 'Write at least 10 characters.';

  if (Object.keys(errors).length > 0) return { errors };
  return { data: { name, email, subject, projectType, message } };
}

function validateCollaboration(body) {
  if (!body || typeof body !== 'object') return { errors: { form: 'Invalid request body.' } };
  if (cleanText(body.botField || body['bot-field'], 100)) {
    return { spam: true };
  }
  const name = cleanText(body.name, 120);
  const email = cleanText(body.email, 180).toLowerCase();
  const company = cleanText(body.company, 160);
  const serviceRequired = cleanText(body.serviceRequired, 100);
  const budgetRange = cleanText(body.budgetRange, 80);
  const timeline = cleanText(body.timeline, 80);
  const description = cleanText(body.description, 4000);

  const errors = {};
  if (name.length < 2) errors.name = 'Enter your name (at least 2 characters).';
  if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
  if (company.length < 2) errors.company = 'Enter your company or brand name.';
  if (!ALLOWED_SERVICES.has(serviceRequired)) errors.serviceRequired = 'Select a valid service.';
  if (description.length < 15) errors.description = 'Describe your project (at least 15 characters).';

  if (Object.keys(errors).length > 0) return { errors };
  return {
    data: { name, email, company, serviceRequired, budgetRange, timeline, description }
  };
}

function validateSubscribe(body) {
  if (!body || typeof body !== 'object') return { errors: { email: 'Invalid request body.' } };
  if (cleanText(body.botField || body['bot-field'], 100)) {
    return { spam: true };
  }
  const email = cleanText(body.email, 180).toLowerCase();
  const consent = body.consent === true || body.consent === 'yes' || body.consent === 'on' || body.consent === 'true';

  const errors = {};
  if (!EMAIL_RE.test(email)) errors.email = 'Add a valid email address.';
  if (!consent) errors.consent = 'Please confirm consent to subscribe.';

  if (Object.keys(errors).length > 0) return { errors };
  return { data: { email, consent: 1 } };
}

function validateAnalytics(body) {
  if (!body || typeof body !== 'object') return { errors: { eventType: 'Invalid payload.' } };
  const eventType = cleanText(body.eventType, 40);
  const projectName = cleanText(body.projectName, 120);
  const targetUrl = cleanText(body.targetUrl, 300);

  if (!ALLOWED_EVENTS.has(eventType)) {
    return { errors: { eventType: 'Unsupported analytics event.' } };
  }
  return { data: { eventType, projectName, targetUrl } };
}

function validateStatus(status) {
  const s = cleanText(status, 30);
  return ALLOWED_STATUSES.has(s) ? s : null;
}

module.exports = {
  ALLOWED_SERVICES,
  ALLOWED_STATUSES,
  validateContact,
  validateCollaboration,
  validateSubscribe,
  validateAnalytics,
  validateStatus
};
