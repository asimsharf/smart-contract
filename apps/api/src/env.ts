/**
 * Load .env before any other modules.
 * Must be imported first in main.ts.
 */
import { config } from 'dotenv';
import { resolve } from 'path';

const root = process.cwd().endsWith('dist') ? resolve(process.cwd(), '..') : process.cwd();
config({ path: resolve(root, '.env') });
config({ path: resolve(root, '.env.local') });
