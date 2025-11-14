const admin = require('firebase-admin');
const fs = require('fs');

// This initializer expects either:
// - An environment variable FIREBASE_SERVICE_ACCOUNT_PATH with a path to a service account JSON file, or
// - An environment variable FIREBASE_SERVICE_ACCOUNT_JSON containing the JSON text.

function initAdmin() {
  if (admin.apps && admin.apps.length) return admin.app();

  let serviceAccount = null;
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  } else if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
    serviceAccount = JSON.parse(fs.readFileSync(process.env.FIREBASE_SERVICE_ACCOUNT_PATH, 'utf8'));
  } else {
    // Try to detect a firebase-admin.json file at project root as a convenience for local dev
    try {
      const possible = [
        './firebase-admin.json',
        './firebase/serviceAccount.json',
        './serviceAccountKey.json'
      ];
      for (const p of possible) {
        if (fs.existsSync(p)) {
          serviceAccount = JSON.parse(fs.readFileSync(p, 'utf8'));
          break;
        }
      }
      if (!serviceAccount) {
        console.warn('Firebase admin not initialized: provide FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_JSON');
        return null;
      }
    } catch (e) {
      console.warn('Firebase admin not initialized: error reading local service account file', e && e.message);
      return null;
    }
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
  return admin;
}

module.exports = { initAdmin, admin };
