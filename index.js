'use strict';

// Set global configuration to handle both ES modules and CommonJS
process.env.NODE_ENV = process.env.NODE_ENV || 'development';
process.env.BABEL_ENV = process.env.BABEL_ENV || process.env.NODE_ENV;

// Register the entry point
require('./node_modules/expo-router/entry'); 