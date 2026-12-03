// AI break advice. Sends the trip summary (no personal data) to an LLM and returns short advice.
// Turned on by adding ANTHROPIC_API_KEY in Vercel > Project > Settings > Environment Variables.
module.exports = async (req, res) => {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) { res.status(200).json({ error: 'not_configured' }); return; }
  if (req.method !== 'POST') { res.status(405).json({ error: 'Use POST' }); return; }
  let trip = req.body;
  try { if (typeof trip === 'string') trip = JSON.parse(trip); } catch (e) { res.status(400).json({ error: 'Bad JSON' }); return; }
  const prompt = 'You are an assistant for a US commercial truck driver. Using federal hours-of-service rules '
    + '(11 hours driving limit, 30-minute break after 8 hours of driving, 10 hours off duty before driving again), '
    + 'advise when and where to take breaks on this trip, which stop to sleep at if needed, and which nearby food, '
    + 'repair and fuel options to use. Only use places listed in the data. Reply in at most 6 short bullet points.\n\n'
    + 'Trip data (JSON):\n' + JSON.stringify(trip).slice(0, 8000);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: process.env.AI_MODEL || 'claude-haiku-5-5', max_tokens: 500,
        messages: [{ role: 'user', content: prompt }] })
    });
    const j = await r.json();
    if (!r.ok) { res.status(502).json({ error: (j.error && j.error.message) || 'AI error ' + r.status }); return; }
    res.status(200).json({ text: (j.content || []).map(c => c.text || '').join('').trim() });
  } catch (e) {
    res.status(502).json({ error: 'AI request failed: ' + e.message });
  }
};
