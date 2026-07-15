const express = require('express');
const { AppDataSource } = require('./dist/data-source');

const app = express();
const PORT = 3001;

// Security: Add a secret key
const SECRET_KEY = 'setup-secret-' + Date.now();
console.log('\n🔑 Your setup URL: http://localhost:' + PORT + '/setup?key=' + SECRET_KEY + '\n');

app.get('/setup', async (req, res) => {
  if (req.query.key !== SECRET_KEY) {
    return res.status(403).send('Forbidden: Invalid key');
  }

  try {
    res.write('Connecting to database...\n');
    await AppDataSource.initialize();
    res.write('✅ Database connected!\n\n');

    res.write('Running setup...\n');
    require('./dist/setup');
    res.write('✅ Setup completed!\n\n');

    res.write('Running seed...\n');
    require('./dist/seed');
    res.write('✅ Seed completed!\n\n');

    res.end('🎉 All done! You can close this page.');
    
    setTimeout(() => process.exit(0), 2000);
  } catch (error) {
    res.write('❌ Error: ' + error.message + '\n');
    res.end();
  }
});

app.listen(PORT, () => {
  console.log('Setup server running...');
});
