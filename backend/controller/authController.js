import bcrypt from 'bcrypt';
import validator from 'validator';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AuthSession, { sessionIdleMs } from '../models/AuthSession.js';
import { loginUser } from './profileController.js';

function sessionDetails(session) {
  const lastActivityAt = session.lastActivityAt || session.createdAt;
  return {
    id: session.id,
    lastActivityAt,
    expiresAt: new Date(Math.min(session.expiresAt.getTime(), lastActivityAt.getTime() + sessionIdleMs)),
  };
}

// نوی حساب یوازې د اډمین له خوندي users لارې جوړېږي.
export const createUser = async (req, res) => {
  try {
    const { name, email, password, role = 'patient' } = req.body || {};

    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (!validator.isLength(name.trim(), { min: 2, max: 100 })) {
      return res.status(400).json({ message: 'Name must have between 2 and 100 characters' });
    }
    if (!validator.isEmail(email.trim())) {
      return res.status(400).json({ message: 'Please enter a valid email' });
    }
    if (!validator.isLength(password, { min: 12 }) || !validator.isByteLength(password, { max: 72 })) {
      return res.status(400).json({ message: 'Password must have at least 12 characters and at most 72 UTF-8 bytes' });
    }
    if (typeof role !== 'string' || !validator.isIn(role, User.schema.path('role').enumValues)) {
      return res.status(400).json({ message: 'Please select a valid user role' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, password: hashedPassword, role });

    res.status(201).json({
      message: 'User account created successfully',
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'This email is already registered' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Please check your name, email and password' });
    }
    res.status(500).json({ message: 'Unable to create user account. Please try again' });
  }
};

export const signin = async (req, res) => {
  try {
    const { email, password, role } = req.body || {};

    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    if (!validator.isEmail(email.trim()) || validator.isEmpty(password) || !validator.isByteLength(password, { max: 72 })) {
      return res.status(400).json({ message: 'Please enter a valid email and password' });
    }
    if (role !== undefined && (typeof role !== 'string' || !validator.isIn(role, User.schema.path('role').enumValues))) {
      return res.status(400).json({ message: 'Please select a valid user role' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password +avatar');
    if (!user || user.deletedAt || user.isActive === false || !user.password || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    // ټاکلی رول له ثبت شوي رول سره پرتله کوو؛ د حساب صلاحیت نه بدلوو.
    if (role !== undefined && role !== user.role) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // هر بریالی login جلا session او جلا token لري.
    const session = new AuthSession({
      user: user._id,
      authVersion: user.authVersion,
      lastActivityAt: new Date(),
      expiresAt: new Date(Date.now() + sessionIdleMs),
    });
    const token = jwt.sign({ id: user.id, sid: session.id }, process.env.JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    // لومړی token جوړوو؛ که secret ناسم وي، تش session نه ثبتېږي.
    await session.save();

    res.set('Cache-Control', 'no-store');
    res.json({
      message: 'Signin successful',
      token,
      session: sessionDetails(session),
      user: loginUser(user),
    });
  } catch (error) {
    res.status(500).json({ message: 'Signin failed. Please try again' });
  }
};

// یوازې څرګند فعالیت ناسته اوږدوي؛ ختمه یا لغوه شوې ناسته نه راژوندۍ کېږي.
export const recordActivity = async (req, res) => {
  const body = req.body;
  if (Object.keys(req.query).length || !body || Array.isArray(body) || Object.keys(body).length !== 1
      || !Number.isInteger(body.idleForMs) || body.idleForMs < 0 || body.idleForMs > 60000) {
    return res.status(400).json({ message: 'Send idleForMs as a whole number from 0 to 60000.' });
  }
  try {
    const now = new Date();
    const lastActivityAt = new Date(now.getTime() - body.idleForMs);
    const token = jwt.sign({ id: req.user.id, sid: req.authSession.id }, process.env.JWT_SECRET, {
      algorithm: 'HS256', expiresIn: '1h',
    });
    const session = await AuthSession.findOneAndUpdate({
      _id: req.authSession._id, user: req.user._id, revokedAt: null,
      authVersion: req.user.authVersion,
      expiresAt: { $gt: now },
      $or: [
        { lastActivityAt: { $gt: new Date(now.getTime() - sessionIdleMs) } },
        { lastActivityAt: { $exists: false }, createdAt: { $gt: new Date(now.getTime() - sessionIdleMs) } },
      ],
    }, {
      // ناوخته رسېدلی پخوانی request د نوي فعالیت وخت نه شاته کوي.
      $max: { lastActivityAt, expiresAt: new Date(lastActivityAt.getTime() + sessionIdleMs) },
    }, { new: true });
    if (!session) return res.status(401).json({ message: 'Your session has ended. Please signin again' });
    res.json({ token, session: sessionDetails(session) });
  } catch {
    res.status(500).json({ message: 'Unable to renew your session. Please try again' });
  }
};

export const logout = async (req, res) => {
  try {
    const now = new Date();
    // session د protect له لارې راځي؛ client د بل login ID نه شي ټاکلای.
    const result = await AuthSession.updateOne({
      _id: req.authSession._id,
      user: req.user._id,
      revokedAt: null,
      expiresAt: { $gt: now },
    }, {
      $set: { revokedAt: now },
    });
    if (result.modifiedCount !== 1) {
      return res.status(401).json({ message: 'Your session has ended. Please signin again' });
    }
    res.json({ message: 'Logout successful' });
  } catch (error) {
    res.status(500).json({ message: 'Unable to logout. Please try again' });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('+avatar');
    if (!user || user.deletedAt || user.isActive === false || user.authVersion !== req.user.authVersion) return res.status(401).json({ message: 'Please signin again' });
    res.set('Cache-Control', 'no-store');
    res.json({ user: loginUser(user), session: sessionDetails(req.authSession) });
  } catch { res.status(500).json({ message: 'Unable to load your account' }); }
};

export const getAdmin = (req, res) => {
  res.json({ message: 'Admin access granted' });
};

