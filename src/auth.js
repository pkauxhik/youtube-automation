import { authorize } from './upload.js';

authorize().catch((err) => {
  console.error('Auth failed:', err.message);
  process.exit(1);
});
