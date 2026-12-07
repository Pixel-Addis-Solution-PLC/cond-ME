#!/usr/bin/env node

// Load environment variables
require('dotenv').config();

const { AppDataSource } = require('./dist/data-source');

async function runSetupAndSeed() {
  try {
    console.log('Connecting to database...');
    await AppDataSource.initialize();
    console.log('Database connected successfully!');

    console.log('\n=== Running Setup ===');
    const setup = require('./dist/setup');
    
    console.log('\n=== Running Seed ===');
    const seed = require('./dist/seed');
    
    console.log('\n✅ Setup and seed completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

runSetupAndSeed();
