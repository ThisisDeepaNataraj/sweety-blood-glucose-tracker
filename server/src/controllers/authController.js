const env = require('../config/env');
const authService = require('../services/authService');

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const { user, token } = await authService.registerUser({ name, email, password });

    res.cookie(env.cookieName, token, getCookieOptions());
    return res.status(201).json({
      message: 'Account created successfully.',
      user,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const { user, token } = await authService.loginUser({ email, password });

    res.cookie(env.cookieName, token, getCookieOptions());
    return res.status(200).json({
      message: 'Login successful.',
      user,
    });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res) {
  return res.status(200).json({
    user: req.user,
  });
}

async function logout(_req, res) {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
  });

  return res.status(200).json({
    message: 'Logged out successfully.',
  });
}

module.exports = {
  register,
  login,
  me,
  logout,
};
