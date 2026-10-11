const { openDb } = require('./db');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3001;
const db = openDb(); // creates data/healthcover.db from init.sql if needed
createApp(db).listen(PORT, () => console.log(`HealthCoverSim API running on http://localhost:${PORT}`));
