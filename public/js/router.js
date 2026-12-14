/**
 * 论衡 · 极简 hash 路由
 * 路由形如：#/debate/d_ai_jobs 、 #/library/ad-hominem
 */

export function parseRoute(hash = window.location.hash) {
  const raw = (hash || '#/').replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const query = Object.fromEntries(new URLSearchParams(queryPart || ''));

  if (segments.length === 0) return { name: 'home', query };
  if (segments[0] === 'debate' && segments[1]) return { name: 'debate', id: segments[1], query };
  if (segments[0] === 'library' && segments[1]) return { name: 'fallacy', id: segments[1], query };
  if (segments[0] === 'library') return { name: 'library', query };
  if (segments[0] === 'guide') return { name: 'guide', query };
  return { name: 'notfound', query };
}

export function navigate(hash, { replace = false } = {}) {
  const target = hash.startsWith('#') ? hash : `#${hash.startsWith('/') ? '' : '/'}${hash}`;
  if (replace) {
    window.location.replace(target);
  } else if (window.location.hash === target) {
    window.dispatchEvent(new Event('hashchange'));
  } else {
    window.location.hash = target;
  }
}

export function onRouteChange(handler) {
  const listener = () => handler(parseRoute());
  window.addEventListener('hashchange', listener);
  listener();
  return () => window.removeEventListener('hashchange', listener);
}

export function debateHref(id) {
  return `#/debate/${id}`;
}

export function fallacyHref(id) {
  return `#/library/${id}`;
}
