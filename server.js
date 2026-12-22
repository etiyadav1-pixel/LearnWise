// Runs the app on your own computer: npm start, then open http://localhost:3000
// Pages come from public/. Everything under /api uses the same code as the live site.
require('dotenv').config();
const express = require('express');
const path = require('path');
const api = require('./api/index.js');
const { brand } = require('./public/config.js');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.all('/api/*', api);

app.listen(PORT, () => {
  console.log(`${brand} is running. Open http://localhost:${PORT}`);
});
