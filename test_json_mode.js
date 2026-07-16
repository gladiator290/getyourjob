const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env.local') });

const apiKey = process.env.LLM_API_KEY;
const model = 'gemini-3.5-flash';
const endpoint = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';

async function testJsonMode() {
  console.log(`Testing Gemini Json Mode on: ${endpoint}`);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: 'Return a JSON object with a key "greeting" containing hello.' },
          { role: 'user', content: 'Say hello' }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.1
      })
    });

    if (response.ok) {
      const data = await response.json();
      console.log('Success response:', JSON.stringify(data, null, 2));
    } else {
      console.error(`Failed with status ${response.status}:`, await response.text());
    }
  } catch (err) {
    console.error('Crashed:', err);
  }
}

testJsonMode();
