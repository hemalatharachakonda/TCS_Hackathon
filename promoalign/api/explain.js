// Runs on Vercel's server, so the Groq key never reaches the browser or GitHub.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const facts = String(req.body?.facts || "").slice(0, 2000);
  if (!facts) return res.status(400).json({ error: "No campaign data" });
  if (!process.env.GROQ_API_KEY) return res.status(500).json({ error: "GROQ_API_KEY is not set in Vercel" });
  try {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
        reasoning_effort: "low",
        max_completion_tokens: 900,
        temperature: 0.3,
        messages: [
          { role: "system", content: "You help a retail manager. Use only the facts given and never invent or recalculate numbers. Reply in plain text: 'Why:' (2 sentences), 'Risks:' (2 short points), 'Customer message:' (1 friendly line). If the campaign is blocked, explain why and write no customer message." },
          { role: "user", content: facts }
        ]
      })
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: data.error?.message || "Groq request failed" });
    res.status(200).json({ text: data.choices[0].message.content });
  } catch (e) {
    res.status(502).json({ error: "Could not reach Groq" });
  }
}
