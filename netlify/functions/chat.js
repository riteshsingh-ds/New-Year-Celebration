// Netlify Serverless Function: netlify/functions/chat.js
// Reads GEMINI_API_KEY securely from Netlify Environment Variables
// Endpoint: /.netlify/functions/chat

exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method Not Allowed' })
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'GEMINI_API_KEY is NOT set in Netlify Environment Variables. Add it and Redeploy.' })
    };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { contents, systemInstruction } = body;

    if (!contents || !Array.isArray(contents)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid request body: contents array is required.' })
      };
    }

    const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents, systemInstruction })
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        headers,
        body: JSON.stringify({
          error: data?.error?.message || `Gemini API returned HTTP ${response.status} for model "${model}"`
        })
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(data)
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message || 'Server error inside Netlify Function' })
    };
  }
};
