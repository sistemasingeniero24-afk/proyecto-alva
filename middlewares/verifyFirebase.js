const { initAdmin } = require('../firebase/admin');

module.exports = async function verifyFirebase(req, res, next) {
  try {
    const admin = initAdmin();
    if (!admin) {
      // If admin SDK not configured, fall back to session-based auth.
      if (req.session && req.session.user) {
        req.user = req.session.user;
      }
      return next();
    }

    // Token from Authorization: Bearer <ID_TOKEN>
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer (.+)$/);
    if (!match) {
      // allow existing session-based auth as fallback
      if (req.session && req.session.user) {
        req.user = req.session.user;
        return next();
      }
      return res.status(401).send('No token provided');
    }

    const idToken = match[1];
    const decoded = await admin.auth().verifyIdToken(idToken);
    req.user = { uid: decoded.uid, email: decoded.email };
    next();
  } catch (err) {
    console.error('verifyFirebase error:', err);
    return res.status(401).send('Invalid token');
  }
};
