import nodemailer from 'nodemailer';
import Groq from 'groq-sdk';
import { env } from '../config/env';

const groq = new Groq({ apiKey: env.GROQ_API_KEY });

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: env.SMTP_EMAIL,
    pass: env.SMTP_APP_PASSWORD,
  },
});

interface LeadInfo {
  name: string;
  category: string;
  address: string;
  phone: string;
  website: string;
  email: string;
}

function truncateAddress(addr: string): string {
  return addr.length > 60 ? addr.substring(0, 60) + '...' : addr || 'your area';
}

export async function generateEmail(lead: LeadInfo): Promise<{ subject: string; body: string }> {
  const prompt = `You are a web developer named ${env.SENDER_NAME} reaching out to local businesses.

Write a professional email to ${lead.name}, a ${lead.category || 'business'} in ${truncateAddress(lead.address)}.

Rules:
- Subject: "Helping ${lead.name} grow online"
- Compliment their business
- Offer to build them a modern website or improve their current one
${lead.website ? `- Mention you noticed they already have a website (${lead.website}) and suggest improvements` : '- Mention many businesses in their category benefit from having a professional website'}
- Show your portfolio: ${env.SENDER_PORTFOLIO}
- Keep it ~120 words
- Professional tone
- Sign with: ${env.SENDER_NAME}

Return ONLY the email body as plain text. Do not include a subject line in the body.`;

  const models = ['llama-3.1-8b-instant', 'llama-3.3-70b-versatile', 'meta-llama/llama-4-scout-17b-16e-instruct'];
  let body = '';
  let lastError: unknown;

  for (const model of models) {
    try {
      const completion = await groq.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model,
        temperature: 0.7,
        max_tokens: 400,
      });
      body = completion.choices[0]?.message?.content?.trim() || '';
      if (body) break;
    } catch (err) {
      lastError = err;
      console.warn(`Groq model ${model} failed:`, (err as Error).message);
    }
  }

  if (!body) {
    throw new Error(`All Groq models failed: ${(lastError as Error)?.message}`);
  }
  const subject = `Helping ${lead.name} grow online`;

  return { subject, body };
}

export async function sendEmail(
  to: string,
  subject: string,
  body: string
): Promise<void> {
  const htmlBody = body
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => `<p style="margin:0 0 8px;color:#374151;font-family:Arial,sans-serif;font-size:14px;line-height:1.6">${line}</p>`)
    .join('');

  const fullHtml = `
    <div style="max-width:600px;margin:0 auto;padding:20px">
      <div style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:20px;border-radius:8px 8px 0 0">
        <h1 style="color:white;margin:0;font-size:20px">Find Lead</h1>
      </div>
      <div style="background:#f9fafb;padding:24px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px">
        ${htmlBody}
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0" />
        <p style="color:#9ca3af;font-size:12px;margin:0">
          Sent via Find Lead — ${env.SENDER_NAME}
          <br/>
          <a href="${env.SENDER_PORTFOLIO}" style="color:#6366f1">${env.SENDER_PORTFOLIO}</a>
        </p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"${env.SENDER_NAME}" <${env.SMTP_EMAIL}>`,
    to,
    subject,
    html: fullHtml,
  });
}
