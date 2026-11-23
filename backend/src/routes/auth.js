const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Team, Project, WorkLog, Alert, Task, Setting, Session } = require('../models');
const { JWT_SECRET, sign, authRequired, attachUser, ah, parseCookies } = require('../middleware/auth');
const { dayStr, slotForNow, fmtDateLong, isWorkday, getHolidayInfo } = require('../util/time');
const { parseDeviceInfo } = require('../util/device');
const { emitToUser } = require('../sockets');

const router = express.Router();

// POST /api/auth/login
router.post('/login', ah(async (req, res) => {
  const { email, password, remember } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).populate('team');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (!user.active) return res.status(403).json({ error: 'This account has been deactivated' });

  const dev = parseDeviceInfo(req);
  const session = await Session.create({
    user: user._id,
    deviceType: dev.deviceType,
    browser: dev.browser,
    os: dev.os,
    ip: dev.ip,
    userAgent: (req.headers && req.headers['user-agent']) || '',
    createdAt: new Date(),
    lastActiveAt: new Date()
  });

  const token = sign(user, session._id);
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  };
  if (remember) {
    cookieOptions.maxAge = 7 * 24 * 60 * 60 * 1000;
  }
  res.cookie('devtrack_token', token, cookieOptions);
  res.json({ token, user: await mePayload(user), sessionId: String(session._id) });
}));


// POST /api/auth/logout
router.post('/logout', ah(async (req, res) => {
  try {
    const header = req.headers.authorization || '';
    let token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      const cookies = parseCookies(req);
      token = cookies.devtrack_token || cookies.token || null;
    }
    if (token) {
      const payload = jwt.verify(token, JWT_SECRET);
      if (payload.sid) {
        await Session.findByIdAndDelete(payload.sid);
        emitToUser(String(payload.sub), 'session:revoked', { sessionId: String(payload.sid) });
      }
    }
  } catch (_e) {
    // ignore
  }
  res.clearCookie('devtrack_token');
  res.json({ ok: true, message: 'Logged out successfully' });
}));

async function mePayload(user) {
  const out = {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    initials: user.initials,
    github: user.github,
    jobTitle: user.jobTitle,
    lunchSlot: user.lunchSlot || 12,
    teamName: '',
    projectName: '',
    leaderName: '',
    joined: user.joinedAt
  };
  if (user.role === 'developer') {
    const allTeams = await Team.find({
      $or: [
        { members: user._id },
        { members: String(user._id) },
        { leader: user._id },
        { leader: String(user._id) },
        ...(user.team ? [{ _id: user.team }] : [])
      ]
    }).populate('leader', 'name').populate('project');

    // Find active ongoing project first, otherwise fallback to first team
    let activeTeam = null;
    let activeProject = null;

    for (const t of allTeams) {
      if (t.project) {
        if (t.project.status === 'ongoing') {
          activeTeam = t;
          activeProject = t.project;
          break;
        } else if (!activeProject) {
          activeTeam = t;
          activeProject = t.project;
        }
      } else if (!activeTeam) {
        activeTeam = t;
      }
    }

    if (!activeProject && activeTeam) {
      activeProject = await Project.findOne({ team: activeTeam._id });
    }

    if (activeTeam) {
      out.teamName = activeTeam.name;
      out.leaderName = activeTeam.leader ? activeTeam.leader.name : '';
      if (activeProject) {
        out.projectName = activeProject.name;
      }
      // Ensure user.team points to this active team
      if (String(user.team) !== String(activeTeam._id)) {
        User.findByIdAndUpdate(user._id, { team: activeTeam._id }).exec().catch(() => {});
      }
    }
  } else if (user.role === 'leader') {
    const teams = await Team.find({
      $or: [
        { leader: user._id },
        { leader: String(user._id) },
        ...(user.team ? [{ _id: user.team }] : [])
      ]
    }).populate('project', 'name');
    const projs = teams.map((t) => (t.project ? t.project.name : null)).filter(Boolean);
    const uniqueProjs = Array.from(new Set(projs));
    const teamNames = Array.from(new Set(teams.map((t) => t.name).filter(Boolean)));
    out.teamName = teamNames.join(', ');
    out.projectName = uniqueProjs.join(', ');
    out.projectNames = uniqueProjs;
    out.teams = teams.map((t) => ({ id: String(t._id), name: t.name, projectName: t.project?.name || '' }));
  } else if (user.role === 'manager') {
    const projects = await Project.find({ manager: user._id });
    out.projectName = `${projects.length} project${projects.length === 1 ? '' : 's'}`;
  }
  return out;
}

const { alertQueryFor } = require('./alerts');

async function badgeCounts(user) {
  const today = dayStr();
  const badges = { alerts: 0, approvals: 0, pendingWorks: 0 };
  
  const alertQuery = await alertQueryFor(user);
  badges.alerts = await Alert.countDocuments({ ...alertQuery, read: false });

  if (user.role === 'developer') {
    // Cleanup any orphaned targeted feedback tasks whose linked log has been approved
    const orphanedTasks = await Task.find({
      assignee: user._id,
      status: { $ne: 'completed' },
      linkedLog: { $ne: null }
    }).populate('linkedLog', 'review');
    for (const ot of orphanedTasks) {
      if (ot.linkedLog && ot.linkedLog.review === 'approved') {
        ot.status = 'completed';
        await ot.save();
      }
    }

    // Work logs requiring developer action or currently in progress / blocked
    const inProgressLogs = await WorkLog.find({
      developer: user._id,
      $or: [
        { review: { $in: ['changes_requested', 'rejected'] } },
        { status: { $in: ['progress', 'blocked'] } }
      ]
    });
    const pendingLogsCount = inProgressLogs.filter(l => !(l.status === 'done' && l.review === 'approved')).length;

    badges.approvals = await WorkLog.countDocuments({
      developer: user._id,
      review: { $in: ['changes_requested', 'rejected'] }
    });

    const tasks = await Task.find({
      assignee: user._id,
      status: { $ne: 'completed' },
      type: { $ne: 'targeted_feedback' }
    }).populate('linkedLog', 'review status');

    let pendingTasksCount = 0;
    for (const t of tasks) {
      if (!t.linkedLog || !(t.linkedLog.review === 'approved' && t.linkedLog.status === 'done')) {
        pendingTasksCount++;
      }
    }

    badges.pendingWorks = pendingLogsCount + pendingTasksCount;
  } else if (user.role === 'leader') {
    const { scopeFor } = require('../util/scope');
    const scope = await scopeFor(user);
    badges.approvals = await WorkLog.countDocuments({
      team: { $in: scope.teamIds }, date: today, review: 'pending'
    });
  }
  return badges;
}

// GET /api/auth/me  -> { user, badges, serverDate, currentSessionId }
router.get('/me', authRequired, attachUser, ah(async (req, res) => {
  const settings = await Setting.get();
  const now = new Date();
  const isWork = isWorkday(now, settings);
  const holidayInfo = getHolidayInfo(now, settings);

  // If user has no current session (e.g. older token without sid), establish one
  let currentSessionId = req.sessionId;
  if (!currentSessionId) {
    const dev = parseDeviceInfo(req);
    const newSession = await Session.create({
      user: req.user._id,
      deviceType: dev.deviceType,
      browser: dev.browser,
      os: dev.os,
      ip: dev.ip,
      userAgent: (req.headers && req.headers['user-agent']) || '',
      createdAt: new Date(),
      lastActiveAt: new Date()
    });
    currentSessionId = String(newSession._id);
    req.sessionId = currentSessionId;
  }

  res.json({
    user: await mePayload(req.user),
    badges: await badgeCounts(req.user),
    serverDate: fmtDateLong(now),
    currentSlot: slotForNow(settings),
    currentSessionId,
    isWorkday: isWork,
    isHoliday: holidayInfo.isHoliday,
    holiday: holidayInfo,
    settings: {
      companyName: settings.companyName || 'DevTrack Workspace',
      logoUrl: settings.logoUrl || '',
      brandTagline: settings.brandTagline || 'Pro',
      supportEmail: settings.supportEmail || 'admin@devtrack.io',
      workStartHour: settings.workStartHour,
      workEndHour: settings.workEndHour,
      minWords: settings.minWords,
      eodDeadline: settings.eodDeadline,
      workDays: settings.workDays || [1, 2, 3, 4, 5],
      holidays: settings.holidays || []
    }
  });
}));

// GET /api/auth/sessions -> List all connected devices/sessions for the logged-in user
router.get('/sessions', authRequired, attachUser, ah(async (req, res) => {
  // Ensure the current device exists in the session list
  if (req.sessionId) {
    const exists = await Session.findById(req.sessionId);
    if (!exists) {
      const dev = parseDeviceInfo(req);
      const s = await Session.create({
        _id: req.sessionId,
        user: req.user._id,
        deviceType: dev.deviceType,
        browser: dev.browser,
        os: dev.os,
        ip: dev.ip,
        userAgent: (req.headers && req.headers['user-agent']) || '',
        createdAt: new Date(),
        lastActiveAt: new Date()
      });
      req.session = s;
    }
  } else {
    const dev = parseDeviceInfo(req);
    const s = await Session.create({
      user: req.user._id,
      deviceType: dev.deviceType,
      browser: dev.browser,
      os: dev.os,
      ip: dev.ip,
      userAgent: (req.headers && req.headers['user-agent']) || '',
      createdAt: new Date(),
      lastActiveAt: new Date()
    });
    req.sessionId = String(s._id);
  }

  const sessions = await Session.find({ user: req.user._id }).sort({ lastActiveAt: -1 });
  const list = sessions.map((s) => ({
    id: String(s._id),
    deviceType: s.deviceType || 'desktop',
    browser: s.browser || 'Web Browser',
    os: s.os || 'Unknown OS',
    ip: s.ip || 'Unknown IP',
    loginTime: s.createdAt,
    lastActiveAt: s.lastActiveAt,
    isCurrent: req.sessionId ? String(s._id) === String(req.sessionId) : false
  }));

  res.json({ sessions: list });
}));

// DELETE /api/auth/sessions/:id -> Sign out a specific device
router.delete('/sessions/:id', authRequired, attachUser, ah(async (req, res) => {
  const sessionId = req.params.id;
  const target = await Session.findOne({ _id: sessionId, user: req.user._id });
  if (!target) {
    return res.status(404).json({ error: 'Device session not found or already signed out' });
  }

  await Session.findByIdAndDelete(sessionId);
  emitToUser(String(req.user._id), 'session:revoked', { sessionId });

  const isCurrent = req.sessionId && String(sessionId) === String(req.sessionId);
  if (isCurrent) {
    res.clearCookie('devtrack_token');
  }

  res.json({
    ok: true,
    isCurrent: Boolean(isCurrent),
    message: isCurrent ? 'Current session signed out' : 'Device signed out successfully'
  });
}));

// DELETE /api/auth/sessions -> Sign out of all other devices except the current active one
router.delete('/sessions', authRequired, attachUser, ah(async (req, res) => {
  const query = { user: req.user._id };
  if (req.sessionId) {
    query._id = { $ne: req.sessionId };
  }
  const removed = await Session.find(query);
  await Session.deleteMany(query);

  for (const s of removed) {
    emitToUser(String(req.user._id), 'session:revoked', { sessionId: String(s._id) });
  }

  res.json({
    ok: true,
    count: removed.length,
    message: `Signed out of ${removed.length} other device${removed.length === 1 ? '' : 's'}`
  });
}));

// GET /api/auth/stats/public -> live numbers for the login screen
router.get('/stats/public', ah(async (_req, res) => {
  const settings = await Setting.get();
  const today = dayStr();
  const developers = await User.countDocuments({ role: 'developer', active: true });
  const logsToday = await WorkLog.countDocuments({ date: today });
  let onTimeRate = 98;
  const logs = await WorkLog.find({ date: today }, 'hourSlot submittedAt');
  if (logs.length) {
    const onTime = logs.filter((l) => {
      const d = new Date(l.submittedAt);
      const slotEnd = new Date(d);
      slotEnd.setHours(l.hourSlot + 1, 0, 0, 0);
      return d <= slotEnd;
    }).length;
    onTimeRate = Math.round((onTime / logs.length) * 100);
  }
  res.json({
    developers,
    logsToday,
    onTimeRate,
    companyName: settings.companyName || 'DevTrack Workspace',
    logoUrl: settings.logoUrl || '',
    brandTagline: settings.brandTagline || 'Pro'
  });
}));

module.exports = router;
