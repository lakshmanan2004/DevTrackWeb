function parseDeviceInfo(req) {
  const ua = (req.headers && req.headers['user-agent']) || '';
  
  // 1. IP Address
  const forwarded = req.headers && req.headers['x-forwarded-for'];
  let ip = forwarded ? forwarded.split(',')[0].trim() : (req.socket?.remoteAddress || req.ip || '');
  if (ip === '::1' || ip === '::ffff:127.0.0.1' || ip === '127.0.0.1') {
    ip = '127.0.0.1 (Localhost)';
  } else if (ip.startsWith('::ffff:')) {
    ip = ip.replace('::ffff:', '');
  }
  if (!ip) ip = 'Unknown IP';

  // 2. Device Type
  let deviceType = 'desktop';
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) {
    deviceType = 'tablet';
  } else if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile|wpdesktop/i.test(ua)) {
    deviceType = 'mobile';
  }

  // 3. Operating System
  let os = 'Unknown OS';
  if (/windows nt 10\.0/i.test(ua)) os = 'Windows 10/11';
  else if (/windows nt 6\.3/i.test(ua)) os = 'Windows 8.1';
  else if (/windows nt 6\.2/i.test(ua)) os = 'Windows 8';
  else if (/windows nt 6\.1/i.test(ua)) os = 'Windows 7';
  else if (/windows/i.test(ua)) os = 'Windows';
  else if (/iphone/i.test(ua)) {
    const match = ua.match(/cpu iphone os ([0-9_]+)/i);
    os = match ? `iOS ${match[1].replace(/_/g, '.')}` : 'iOS';
  } else if (/ipad/i.test(ua)) {
    const match = ua.match(/cpu os ([0-9_]+)/i);
    os = match ? `iPadOS ${match[1].replace(/_/g, '.')}` : 'iPadOS';
  } else if (/macintosh|mac os x/i.test(ua)) {
    os = 'macOS';
  } else if (/android/i.test(ua)) {
    const match = ua.match(/android\s+([0-9.]+)/i);
    os = match ? `Android ${match[1]}` : 'Android';
  } else if (/cros/i.test(ua)) {
    os = 'ChromeOS';
  } else if (/linux/i.test(ua)) {
    if (/ubuntu/i.test(ua)) os = 'Ubuntu Linux';
    else if (/fedora/i.test(ua)) os = 'Fedora Linux';
    else os = 'Linux';
  }

  // 4. Browser
  let browser = 'Web Browser';
  if (/edg\/([0-9]+)/i.test(ua)) {
    const match = ua.match(/edg\/([0-9]+)/i);
    browser = `Edge ${match ? match[1] : ''}`.trim();
  } else if (/opr\/([0-9]+)|opera/i.test(ua)) {
    const match = ua.match(/opr\/([0-9]+)/i);
    browser = `Opera ${match ? match[1] : ''}`.trim();
  } else if (/samsungbrowser\/([0-9]+)/i.test(ua)) {
    const match = ua.match(/samsungbrowser\/([0-9]+)/i);
    browser = `Samsung Internet ${match ? match[1] : ''}`.trim();
  } else if (/chrome\/([0-9]+)/i.test(ua) && !/edg/i.test(ua)) {
    const match = ua.match(/chrome\/([0-9]+)/i);
    browser = `Chrome ${match ? match[1] : ''}`.trim();
  } else if (/firefox\/([0-9]+)/i.test(ua)) {
    const match = ua.match(/firefox\/([0-9]+)/i);
    browser = `Firefox ${match ? match[1] : ''}`.trim();
  } else if (/version\/([0-9]+).*safari/i.test(ua)) {
    const match = ua.match(/version\/([0-9]+)/i);
    browser = `Safari ${match ? match[1] : ''}`.trim();
  } else if (/safari/i.test(ua)) {
    browser = 'Safari';
  }

  return { deviceType, browser, os, ip };
}

module.exports = { parseDeviceInfo };
