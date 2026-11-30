/**
 * Emergency SMS Gateway Service supporting Twilio and India-compatible Fast2SMS.
 * Never reports 'Sent' unless the upstream provider confirms submission/delivery.
 */

export const getSmsProviderStatus = () => {
  const twilioReady = Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM_NUMBER
  );
  const fast2smsReady = Boolean(process.env.FAST2SMS_API_KEY);

  return {
    configured: twilioReady || fast2smsReady,
    provider: twilioReady ? 'twilio' : fast2smsReady ? 'fast2sms' : 'none',
  };
};

export const formatEmergencySmsText = ({ userName, googleMapsUrl }) => {
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
  const timeStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return `🚨 KAVACH EMERGENCY ALERT!

${userName} may be in an unsafe situation and needs assistance.

Current Location:
${googleMapsUrl || 'Location unavailable (GPS permission denied or offline)'}

Date: ${dateStr}
Time: ${timeStr}

Please contact them immediately.`;
};

const sendViaTwilio = async ({ to, body }) => {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;

  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`;
  const auth = Buffer.from(`${sid}:${token}`).toString('base64');
  const params = new URLSearchParams({ To: to, From: from, Body: body });

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  const data = await response.json();
  if (!response.ok) {
    return {
      status: 'Failed',
      provider: 'twilio',
      providerSid: '',
      detail: data?.message || `Twilio HTTP ${response.status}`,
    };
  }

  return {
    status: data.status === 'queued' ? 'Queued' : 'Sent',
    provider: 'twilio',
    providerSid: data.sid || '',
    detail: `Twilio accepted message (${data.sid}, status: ${data.status}).`,
  };
};

const sendViaFast2Sms = async ({ to, body }) => {
  const apiKey = process.env.FAST2SMS_API_KEY;
  const cleanPhone = to.replace(/\D/g, '').slice(-10);

  const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
    method: 'POST',
    headers: {
      authorization: apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      route: 'q',
      message: body,
      language: 'english',
      flash: 0,
      numbers: cleanPhone,
    }),
  });

  const data = await response.json();
  if (!response.ok || data.return === false) {
    return {
      status: 'Failed',
      provider: 'fast2sms',
      providerSid: '',
      detail: data?.message || `Fast2SMS HTTP ${response.status}`,
    };
  }

  return {
    status: 'Sent',
    provider: 'fast2sms',
    providerSid: data.request_id || '',
    detail: `Fast2SMS submitted message (Request ID: ${data.request_id || 'confirmed'}).`,
  };
};

export const sendSmsMessage = async ({ to, body, authorized = false, isTestSimulation = false }) => {
  if (isTestSimulation) {
    return {
      status: 'Simulated',
      provider: 'safe-test',
      providerSid: '',
      detail: `Safe Test Mode: SMS payload validated for ${to}. No live carrier SMS transmitted.`,
    };
  }

  if (!authorized) {
    return {
      status: 'Not Authorized',
      provider: 'none',
      providerSid: '',
      detail: 'SMS alerts are not authorized by user in Safety Preferences.',
    };
  }

  const { configured, provider } = getSmsProviderStatus();
  if (!configured) {
    return {
      status: 'Not Configured',
      provider: 'none',
      providerSid: '',
      detail: 'No SMS gateway configured (set TWILIO_* or FAST2SMS_API_KEY in backend/.env).',
    };
  }

  try {
    if (provider === 'twilio') {
      return await sendViaTwilio({ to, body });
    }
    return await sendViaFast2Sms({ to, body });
  } catch (error) {
    return {
      status: 'Failed',
      provider,
      providerSid: '',
      detail: error.message,
    };
  }
};
