import jwt from 'jsonwebtoken';
import validator from 'validator';
import User from '../models/User.js';
import AuthSession, { sessionIdleMs } from '../models/AuthSession.js';

export const protect = async (req, res, next) => {
  // Expected header: Authorization: Bearer your-token
  const header = (req.get('Authorization') || '').split(' ');
  if (header.length !== 2 || header[0].toLowerCase() !== 'bearer' || !header[1] || header[1].length > 4096) {
    return res.status(401).json({ message: 'Please send a Bearer token' });
  }

  try {
    const decoded = jwt.verify(header[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!decoded || typeof decoded.id !== 'string' || !validator.isMongoId(decoded.id) || typeof decoded.exp !== 'number') {
      return res.status(401).json({ message: 'Invalid token. Please signin again' });
    }
    if (typeof decoded.sid !== 'string' || !validator.isMongoId(decoded.sid)) {
      return res.status(401).json({ message: 'Please signin again to start a new session' });
    }

    // معتبر token هم باید خپل فعال او نه ختم شوی session ولري.
    const session = await AuthSession.findOne({
      _id: decoded.sid,
      user: decoded.id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
      // عادي API غوښتنې او اتومات خبرتیاوې د ناستې وخت نه اوږدوي.
      $or: [
        { lastActivityAt: { $gt: new Date(Date.now() - sessionIdleMs) } },
        { lastActivityAt: { $exists: false }, createdAt: { $gt: new Date(Date.now() - sessionIdleMs) } },
      ],
    });
    if (!session) {
      return res.status(401).json({ message: 'Your session has ended. Please signin again' });
    }

    const user = await User.findById(decoded.id);
    if (!user || user.deletedAt || user.isActive === false || (session.authVersion || 0) !== (user.authVersion || 0)) {
      return res.status(401).json({ message: 'Please signin again' });
    }

    req.user = user;
    req.authSession = session;
    next();
  } catch (error) {
    if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
      return res.status(401).json({ message: 'Invalid or expired token. Please signin again' });
    }
    res.status(500).json({ message: 'Unable to check your account. Please try again' });
  }
};

export const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Please signin first' });
  }
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'You do not have permission to access this route' });
  }
  next();
};
