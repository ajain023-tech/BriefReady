import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { geminiEnabled } from './agent/gemini.js';

const { MONGODB_URI, JWT_SECRET, PORT = 5000 } = process.env;

if (!MONGODB_URI || !JWT_SECRET) {
  console.error('Missing MONGODB_URI or JWT_SECRET. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`BriefReady API running on port ${PORT}`);
      console.log(`AI engine: ${geminiEnabled() ? 'Gemini (' + (process.env.GEMINI_MODEL || 'gemini-2.5-flash') + ')' : 'demo mode (set GEMINI_API_KEY to use Gemini)'}`);
    });
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
