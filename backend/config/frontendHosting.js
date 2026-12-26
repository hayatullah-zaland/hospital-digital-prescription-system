import express from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function serveFrontend(app) {
  const directory = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));
  const index = path.join(directory, 'index.html');
  if (!existsSync(index)) throw new Error('Build the frontend before starting production.');

  // نامعلوم API ته HTML نه ورکوو؛ اصلي API لارې مخکې ثبت شوې دي.
  app.use('/api', (req, res) => res.status(404).json({ message: 'API route not found' }));
  app.use('/assets', express.static(path.join(directory, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use(express.static(directory, { index: false, maxAge: 0 }));
  // د React پاڼې په مستقیم لینک او Refresh هم پرانیستل کېږي.
  app.get('/{*page}', (req, res, next) => {
    if (req.path.includes('/.') || path.extname(req.path) || !req.accepts('html')) return next();
    res.set('Cache-Control', 'no-store');
    res.sendFile(index);
  });
}
