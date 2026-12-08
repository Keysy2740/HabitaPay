/**
 * Barra de navegación inferior fija para pantallas principales (Panel y Habitaciones).
 */
export function renderBottomNav(activeTab) {
  const isDashboard = activeTab === 'dashboard';
  const isRooms = activeTab === 'rooms';

  return `
    <nav
      aria-label="Navegación principal"
      class="fixed bottom-0 left-0 right-0 hp-nav-shell mx-auto bg-surface-card border-t border-outline-subtle px-page-margin py-2.5 z-20"
    >
      <div class="grid grid-cols-3 items-center gap-2">
        <a
          href="#/dashboard"
          ${isDashboard ? 'aria-current="page"' : ''}
          class="flex flex-col items-center justify-center gap-0.5 py-1 rounded-md ${
            isDashboard
              ? 'text-primary'
              : 'text-on-surface-muted hover:text-on-surface'
          } transition-colors"
        >
          <span
            class="material-symbols-outlined text-headline-md"
            ${isDashboard ? `style="font-variation-settings: 'FILL' 1;"` : ''}
            aria-hidden="true"
          >dashboard</span>
          <span class="font-label text-label-sm">Panel</span>
        </a>

        <a
          href="#/rooms"
          ${isRooms ? 'aria-current="page"' : ''}
          class="flex flex-col items-center justify-center gap-0.5 py-1 rounded-md ${
            isRooms
              ? 'text-primary'
              : 'text-on-surface-muted hover:text-on-surface'
          } transition-colors"
        >
          <span
            class="material-symbols-outlined text-headline-md"
            ${isRooms ? `style="font-variation-settings: 'FILL' 1;"` : ''}
            aria-hidden="true"
          >bed</span>
          <span class="font-label text-label-sm">Habitaciones</span>
        </a>

        <a
          href="#/room-form"
          class="inline-flex items-center justify-center gap-1 bg-primary text-on-primary hover:bg-primary-hover rounded-md px-3 py-2.5 font-label text-label-md transition-colors cursor-pointer"
        >
          + Nueva
        </a>
      </div>
    </nav>
  `;
}
