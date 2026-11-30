import nodemailer from 'nodemailer';
import webpush from 'web-push';
import { sendSmsMessage, getSmsProviderStatus } from './smsService.js';

export const isEmailConfigured = () => {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
};

export const isWebPushConfigured = () => {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
};

export const isSmsConfigured = () => getSmsProviderStatus().configured;

const createTransporter = () => {
  if (!isEmailConfigured()) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

/**
 * Send an email via Nodemailer if SMTP is configured; otherwise report honest status.
 */
export const sendEmailNotification = async ({ to, subject, text, html }) => {
  const transporter = createTransporter();
  if (!transporter) {
    return {
      status: 'Not Configured',
      detail: 'SMTP credentials are not configured in backend/.env. Email was not transmitted.',
    };
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'KAVACH Security <noreply@kavach.local>',
      to,
      subject,
      text,
      html,
    });

    return {
      status: 'Sent',
      detail: `Email accepted (Message ID: ${info.messageId})`,
    };
  } catch (error) {
    return {
      status: 'Failed',
      detail: error.message,
    };
  }
};

/**
 * Send Web Push notification if VAPID keys and subscription exist.
 */
export const sendWebPushNotification = async (subscription, payload) => {
  if (!isWebPushConfigured() || !subscription) {
    return {
      status: 'Not Configured',
      detail: isWebPushConfigured()
        ? 'User has not registered a browser push subscription.'
        : 'VAPID keys are not configured in backend/.env.',
    };
  }

  try {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || 'mailto:security@kavach.local',
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY
    );

    await webpush.sendNotification(subscription, JSON.stringify(payload));
    return { status: 'Sent', detail: 'Web Push delivered.' };
  } catch (error) {
    return { status: 'Failed', detail: error.message };
  }
};

/**
 * Dispatch emergency alerts honestly across Email and SMS gateways.
 */
export const dispatchEmergencyAlerts = async ({
  user,
  contacts,
  alertMessage,
  isDemo = false,
  isSafeTest = false,
}) => {
  if (isDemo || isSafeTest) {
    const label = isSafeTest ? 'Safe Test Mode' : 'KAVACH Preview';
    return contacts.flatMap((c) => [
      {
        contactName: c.name,
        email: c.email,
        phone: c.phone,
        channel: 'email',
        status: 'Simulated',
        provider: 'simulation',
        detail: `${label}: Simulated email alert preview for ${c.name} (${c.email}).`,
      },
      {
        contactName: c.name,
        email: c.email,
        phone: c.phone,
        channel: 'sms',
        status: 'Simulated',
        provider: 'simulation',
        detail: `${label}: Simulated SMS alert preview for ${c.name} (${c.phone}).`,
      },
    ]);
  }

  const results = [];
  const smsAuthorized = Boolean(user.preferences?.smsAlertsAuthorized);
  const emailEnabled = user.preferences?.emailAlerts !== false;

  for (const contact of contacts) {
    // Email channel
    if (emailEnabled && contact.email) {
      const emailRes = await sendEmailNotification({
        to: contact.email,
        subject: `URGENT: KAVACH Emergency SOS Alert from ${user.name}`,
        text: alertMessage,
        html: `<div style="font-family:Arial,sans-serif;background:#080D19;color:#F8FAFC;padding:24px;border-radius:12px;">
          <h2 style="color:#FF4757;margin-top:0;">KAVACH EMERGENCY ALERT</h2>
          <p><strong>${user.name}</strong> (${user.email}) has triggered an emergency SOS alert.</p>
          <pre style="white-space:pre-wrap;background:#101827;padding:16px;border-radius:8px;color:#F8FAFC;border:1px solid #FF4757;">${alertMessage}</pre>
          <p style="color:#94A3B8;font-size:12px;">Sent via KAVACH Personal Safety Platform.</p>
        </div>`,
      });

      results.push({
        contactName: contact.name,
        email: contact.email,
        phone: contact.phone,
        channel: 'email',
        status: emailRes.status,
        provider: 'nodemailer',
        detail: emailRes.detail,
      });
    }

    // SMS channel (Twilio / Fast2SMS)
    if (contact.phone) {
      const smsRes = await sendSmsMessage({
        to: contact.phone,
        body: alertMessage,
        authorized: smsAuthorized,
        isTestSimulation: false,
      });

      results.push({
        contactName: contact.name,
        email: contact.email,
        phone: contact.phone,
        channel: 'sms',
        status: smsRes.status,
        provider: smsRes.provider,
        providerSid: smsRes.providerSid,
        detail: smsRes.detail,
      });
    }
  }

  return results;
};

/**
 * Send a follow-up safe update notification after an alert was already dispatched.
 */
export const dispatchSafeUpdateAlerts = async ({ user, contacts, note = '', isDemo = false }) => {
  const safeMsg = `KAVACH SAFETY UPDATE: ${user.name} has cancelled their previous SOS alert and marked themselves SAFE.${
    note ? ` Note: ${note}` : ''
  } (${new Date().toLocaleString()})`;

  if (isDemo) {
    return contacts.map((c) => ({
      contactName: c.name,
      email: c.email,
      phone: c.phone,
      channel: 'demo',
      status: 'Simulated',
      detail: `KAVACH Preview: Simulated Safe Update for ${c.name}.`,
    }));
  }

  const results = [];
  const smsAuthorized = Boolean(user.preferences?.smsAlertsAuthorized);

  for (const contact of contacts) {
    if (contact.email) {
      const emailRes = await sendEmailNotification({
        to: contact.email,
        subject: `KAVACH Safe Update from ${user.name}`,
        text: safeMsg,
      });
      results.push({
        contactName: contact.name,
        email: contact.email,
        phone: contact.phone,
        channel: 'email',
        status: emailRes.status,
        provider: 'nodemailer',
        detail: emailRes.detail,
      });
    }
    if (contact.phone && smsAuthorized) {
      const smsRes = await sendSmsMessage({
        to: contact.phone,
        body: safeMsg,
        authorized: true,
        isTestSimulation: false,
      });
      results.push({
        contactName: contact.name,
        email: contact.email,
        phone: contact.phone,
        channel: 'sms',
        status: smsRes.status,
        provider: smsRes.provider,
        providerSid: smsRes.providerSid,
        detail: smsRes.detail,
      });
    }
  }
  return results;
};
