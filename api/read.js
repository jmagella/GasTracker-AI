// Vercel serverless function: reads odometer + pump photos with Claude vision.
// Env vars: ANTHROPIC_API_KEY (required), ACCESS_CODE (optional, simple passcode).

export const config = { api: { bodyParser: { sizeLimit: '8mb' } } };

const PROMPT = `You are reading photos taken at a gas station.
Image roles are given in the labels. Return ONLY a JSON object, no prose:
{
  "odometer_miles": number|null,   // from the dashboard photo, whole miles (ignore trip meters)
  "gallons": number|null,          // gallons pumped
  "price_per_gallon": number|null, // USD
  "total_cost": number|null,       // USD
  "fuel_grade": string|null,       // e.g. "Regular 87"
  "brand": string|null             // station brand if visible
}
Use null for anything you cannot read with confidence. Do not guess digits.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const code = process.env.ACCESS_CODE;
  if (code && req.headers['x-access-code'] !== code) {
    return res.status(401).json({ error: 'Bad access code' });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY not set' });
  }

  const { odometer, pump } = req.body || {};
  const content = [];
  const add = (label, dataUrl) => {
    if (!dataUrl) return;
    const m = /^data:(image\/\w+);base64,(.+)$/.exec(dataUrl);
    if (!m) return;
    content.push({ type: 'text', text: label });
    content.push({ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } });
  };
  add('Photo 1: odometer / dashboard', odometer);
  add('Photo 2: gas pump display', pump);
  if (!content.length) return res.status(400).json({ error: 'No images' });
  content.push({ type: 'text', text: PROMPT });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.MODEL || 'claude-haiku-5-5',
        max_tokens: 400,
        messages: [{ role: 'user', content }],
      }),
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: data?.error?.message || 'Upstream error' });
    const text = (data.content || []).map(c => c.text || '').join('');
    const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    return res.status(200).json(json);
  } catch (e) {
    return res.status(500).json({ error: 'Could not read photos: ' + e.message });
  }
}
