import './styles/theme.css';
import { renderFooter } from './components/Footer.js';
import { subscribeToAuthChanges } from './services/authService.js';
import { renderAuthScreen } from './screens/AuthScreen.js';
import { renderDashboardScreen } from './screens/DashboardScreen.js';
import { renderRoomDetailScreen } from './screens/RoomDetailScreen.js';
import { renderRoomFormScreen } from './screens/RoomFormScreen.js';
import { renderRoomsListScreen } from './screens/RoomsListScreen.js';

const appRoot = document.getElementById('app');

let authResolved = false;
let currentUser = null;

function renderBootLoading() {
  appRoot.innerHTML = `
    <div class="hp-mobile-shell flex flex-col justify-between px-page-margin py-gutter-lg">
      <div class="flex-1 flex flex-col items-center justify-center gap-3 text-center">
        <div class="w-10 h-10 rounded-full border-4 border-primary/20 border-t-primary animate-spin" aria-hidden="true"></div>
        <p class="font-label text-label-md text-on-surface-muted">Cargando HabitaPay...</p>
      </div>
      ${renderFooter()}
    </div>
  `;
}

function parseRoute() {
  const rawHash = window.location.hash || '';
  const cleaned = rawHash.replace(/^#/, '');
  if (!cleaned || cleaned === '/') return { path: '/' };

  const segments = cleaned.split('/').filter(Boolean);
  return {
    path: `/${segments[0]}`,
    param: segments[1] ? decodeURIComponent(segments[1]) : null,
  };
}

function renderCurrentRoute() {
  if (!authResolved) {
    renderBootLoading();
    return;
  }

  const { path, param } = parseRoute();

  if (!currentUser) {
    if (path !== '/login') {
      window.location.hash = '#/login';
      return;
    }
    renderAuthScreen(appRoot);
    return;
  }

  if (path === '/' || path === '/login') {
    window.location.hash = '#/dashboard';
    return;
  }

  if (path === '/dashboard') {
    renderDashboardScreen(appRoot);
    return;
  }

  if (path === '/rooms') {
    renderRoomsListScreen(appRoot);
    return;
  }

  if (path === '/room-form') {
    renderRoomFormScreen(appRoot, param || null);
    return;
  }

  if (path === '/room-detail' && param) {
    renderRoomDetailScreen(appRoot, param);
    return;
  }

  window.location.hash = '#/dashboard';
}

renderBootLoading();

window.addEventListener('hashchange', renderCurrentRoute);

subscribeToAuthChanges((user) => {
  authResolved = true;
  currentUser = user;
  renderCurrentRoute();
});
