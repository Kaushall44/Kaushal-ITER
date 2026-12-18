// api/ask.js
const OpenAI = require('openai');
const path = require('path');

const SYSTEM_PROMPT = "You are a HTML, CSS, Django, Java, Python, and Assembly language code generator. For Assembly, always generate MASM (MSME) x86 32-bit code using the Microsoft Macro Assembler syntax. Respond only with complete, fully functional code. No markdown formatting, no code blocks. If multiple files are needed, separate them with a comment.";
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    res.status(405).send("Method Not Allowed");
    return;
  }

  const question = req.query.q;
  if (typeof question !== 'string' || question.trim() === '') {
    res.status(400).send('Error: Missing question parameter. Use ?q=your-question');
    return;
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    res.status(500).send('Error: GROQ_API_KEY not configured');
    return;
  }

  try {
    const openai = new OpenAI({
      baseURL: 'https://api.groq.com/openai/v1',
      apiKey
    });
    const completion = await openai.chat.completions.create({
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: question }
      ],
      model: GROQ_MODEL
    });
    const text = completion.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || text.trim() === '') {
      throw new Error('Groq returned an empty response');
    }

    if (req.query.filename) {
      const safeFilename = path.basename(String(req.query.filename)).replace(/[^\w.-]/g, '_');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.status(200).send(text);
  } catch (error) {
    console.error('Error processing request:', error);
    if (error.status === 401) {
      res.status(401).send('Error: Invalid API key');
    } else if (error.status === 404) {
      res.status(502).send('Error: Configured Groq model is unavailable');
    } else if (error.status === 429) {
      res.status(429).send('Error: API quota exceeded or rate limit');
    } else {
      res.status(500).send(`Error: Failed to process request - ${error.message}`);
    }
  }
};