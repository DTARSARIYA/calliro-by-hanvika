/**
 * WhatsApp Business Cloud API Adapter (India — IN-06 / IN-10).
 * Honest adapter: reports `configured: false` and never claims messages were sent
 * when WHATSAPP_API_TOKEN or WHATSAPP_PHONE_NUMBER_ID are missing.
 */
export function getWhatsAppStatus() {
  const token = process.env.WHATSAPP_API_TOKEN || '';
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
  const publicNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '';
  return {
    configured: Boolean(token && phoneId),
    chatLinkAvailable: Boolean(publicNumber),
    provider: 'whatsapp_business_cloud',
    requiredEnvVars: ['WHATSAPP_API_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID', 'NEXT_PUBLIC_WHATSAPP_NUMBER'],
  };
}

export async function sendWhatsAppTemplate({ toPhone, templateName, params = [] }) {
  const status = getWhatsAppStatus();
  if (!status.configured) {
    return {
      sent: false,
      status: 'blocked_unconfigured',
      message: 'WhatsApp Business API credentials are not configured.',
      templateName,
    };
  }

  const res = await fetch(
    `https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: toPhone,
        type: 'template',
        template: {
          name: templateName,
          language: { code: 'en_IN' },
          components: params.length
            ? [{ type: 'body', parameters: params.map((text) => ({ type: 'text', text: String(text) })) }]
            : [],
        },
      }),
    }
  );

  if (!res.ok) {
    return { sent: false, status: 'api_error', httpStatus: res.status };
  }
  return { sent: true, status: 'sent', data: await res.json() };
}
