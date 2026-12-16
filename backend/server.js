const express = require('express');
const path = require('path');
const cors = require('cors');

const pageApp = express();
const servicesApp = express();

// pageApp setup

pageApp.use(express.static(path.join(__dirname, '../frontend'))); //simplest approach to always point to frontend

pageApp.listen(3000, () => console.log('Server läuft auf Port 3000: http://localhost:3000/index.html'));

// servicesApp setup

servicesApp.use(cors({
  origin: 'http://localhost:3000', 
 // sets up CORS to allow for 1337 info (services) to get to 3000 (page)
  methods: ['GET', 'POST', 'PUT', 'DELETE']
}));

servicesApp.use(express.json());
servicesApp.use('/api/events', require('./services/events'));
servicesApp.use('/api/anfragen', require('./services/anfragen'));
// servicesApp.use('/api/tiere', require('./services/tiere')); // currently empty framework

servicesApp.listen(1337, () => console.log('Services-Server läuft auf Port 1337.'));
