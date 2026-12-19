// Vercel serverless entry: the same Express app as server/, served under /api.
// The MongoDB connection is cached across warm invocations.
import mongoose from 'mongoose';
import { createApp } from '../server/src/app.js';

let app;
let conn;

export default async function handler(req, res) {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ error: 'Server is missing MONGODB_URI or JWT_SECRET.' }));
  }
  if (!conn) conn = mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 }).catch((e) => { conn = null; throw e; });
  try {
    await conn;
  } catch (e) {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ error: 'Database unavailable. Please try again.' }));
  }
  app ||= createApp();
  return app(req, res);
}
