const functions = require('@google-cloud/functions-framework');

const MODEL = 'gemini-2.5-flash-lite';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const receiptSchema = {
  type: 'object',
  properties: {
    restaurantName: { type: 'string' },
    tableNumber: { type: 'string' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          description: { type: 'string' },
          quantity: { type: 'integer' },
          unitPrice: { type: 'number' },
          totalPrice: { type: 'number' },
        },
        required: ['description', 'quantity', 'unitPrice', 'totalPrice'],
      },
    },
    subtotal: { type: 'number' },
    total: { type: 'number' },
    warnings: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: ['restaurantName', 'items', 'subtotal', 'total', 'warnings'],
};

const prompt = `Extract a restaurant bill from this image for a bill-splitting app.

Return only the billable food and drink line items.
Do not include VAT, tax, service charge, tips, payment lines, card details, change, discounts, subtotals, or totals as items.
Merge duplicate identical items when appropriate by increasing quantity.
If a receipt line has quantity 4 and total 100, return quantity 4, unitPrice 25, totalPrice 100.
Use South African rand amounts as plain numbers without currency symbols.
If quantity is unclear, use 1.
If the image is not a receipt or no items are visible, return an empty items array with a warning.
Return JSON matching the provided schema.`;

function setCors(res) {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
}

function cleanBase64(value) {
  return typeof value === 'string' ? value.replace(/^data:image\/\w+;base64,/, '') : '';
}

function parseGeminiJson(data) {
  const text = data?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? '')
    .join('')
    .trim();

  if (!text) throw new Error('Gemini returned no receipt JSON.');
  return JSON.parse(text.replace(/^```json\s*|\s*```$/g, ''));
}

functions.http('helloHttp', async (req, res) => {
  setCors(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).send('');
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Missing GEMINI_API_KEY' });
    }

    const imageBase64 = cleanBase64(req.body?.imageBase64);
    const mimeType = req.body?.mimeType || 'image/jpeg';

    if (!imageBase64) {
      return res.status(400).json({ error: 'Missing imageBase64' });
    }

    const geminiResponse = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: imageBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0,
          response_mime_type: 'application/json',
          response_json_schema: receiptSchema,
        },
      }),
    });

    const data = await geminiResponse.json();

    if (!geminiResponse.ok) {
      return res.status(geminiResponse.status).json({
        error: data?.error?.message || `Gemini failed: ${geminiResponse.status}`,
      });
    }

    return res.status(200).json(parseGeminiJson(data));
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Receipt extraction failed',
    });
  }
});
