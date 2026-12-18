const express = require('express');
const OpenAI = require('openai');
const path = require('path');

require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

// Initialize OpenAI client with Groq configuration
const openai = new OpenAI({
    baseURL: 'https://api.groq.com/openai/v1',
    apiKey: process.env.GROQ_API_KEY || 'missing-api-key'
});

// System prompt for code-only responses
const SYSTEM_PROMPT = "You are a code generator for C, Bash, Java, and Python. Respond only with complete, fully functional code. Do not add comments inside generated programs or scripts. Do not shorten or truncate code or use placeholders. Do not use markdown or code fences, and include no text before or after the code. If multiple files are needed, output their contents sequentially without adding comments."

// Middleware
app.use(express.json());

// Health check endpoint
app.get('/', (req, res) => {
    res.send('Groq Backend Server is running! Use /ask?q=your-question to query AI.');
});

// Main ask endpoint
app.get('/ask', async (req, res) => {
    try {
        const question = req.query.q;

        // Validate question parameter
        if (typeof question !== 'string' || question.trim() === '') {
            return res.status(400).send('Error: Missing question parameter. Use ?q=your-question');
        }

        // Check if API key is configured
        if (!process.env.GROQ_API_KEY) {
            return res.status(500).send('Error: GROQ_API_KEY not configured');
        }

        // Generate response from Groq
        const completion = await openai.chat.completions.create({
            messages: [
                { role: "system", content: SYSTEM_PROMPT },
                { role: "user", content: question }
            ],
            model: GROQ_MODEL,
        });

        const text = completion.choices?.[0]?.message?.content;
        if (typeof text !== 'string' || text.trim() === '') {
            throw new Error('Groq returned an empty response');
        }

        const filename = req.query.filename;
        if (filename) {
            const safeFilename = path.basename(String(filename)).replace(/[^\w.-]/g, '_');
            res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
            res.send(text);
        } else {
            // Return plain text response for clean terminal output
            res.set('Content-Type', 'text/plain; charset=utf-8');
            res.send(text);
        }

    } catch (error) {
        console.error('Error processing request:', error);

        // Handle specific error types
        if (error.status === 401) {
            return res.status(401).send('Error: Invalid API key');
        } else if (error.status === 404) {
            return res.status(502).send('Error: Configured Groq model is unavailable');
        } else if (error.status === 429) {
            return res.status(429).send('Error: API quota exceeded or rate limit');
        } else {
            return res.status(500).send(`Error: Failed to process request - ${error.message}`);
        }
    }
});

// Start locally, while remaining compatible with serverless hosts such as Vercel.
if (require.main === module) {
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on port ${PORT}`);
        console.log(`Usage: curl "http://localhost:${PORT}/ask?q=your-question"`);

        if (!process.env.GROQ_API_KEY) {
            console.warn('WARNING: GROQ_API_KEY environment variable not set!');
        } else {
            console.log(`Server ready to accept requests using Groq model ${GROQ_MODEL}`);
        }
    });
}

module.exports = app;
