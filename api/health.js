module.exports = (req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.status(200).send('Groq Backend Server is running! Use /ask?q=your-question to query AI.');
};
