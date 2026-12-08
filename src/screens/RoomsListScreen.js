import { renderBottomNav } from '../components/BottomNav.js';
import { escapeHtml } from '../components/dom.js';
import { renderFooter } from '../components/Footer.js';
import { renderStatusBadge } from '../components/StatusBadge.js';
import { formatCurrencyPEN } from '../domain/formatters.js';
import {
  calculateMonthlySummary,
  ROOM_STATUS,
} from '../domain/statusCalculator.js';
import { listUserPayments } from '../services/paymentsService.js';
import { listRooms } from '../services/roomsService.js';

const FILTER_OPTIONS = [
  { key: 'todas', label: 'Todas' },
  { key: 'al-dia', label: ROOM_STATUS.UP_TO_DATE },
  { key: 'pendiente', label: ROOM_STATUS.PENDING },
  { key: 'vencido', label: ROOM_STATUS.OVERDUE },
];

function matchesFilter(status, filterKey) {
  if (filterKey === 'todas') return true;
  if (filterKey === 'al-dia') return status === ROOM_STATUS.UP_TO_DATE;
  if (filterKey === 'pendiente') return status === ROOM_STATUS.PENDING;
  if (filterKey === 'vencido') return status === ROOM_STATUS.OVERDUE;
  return true;
}

export async function renderRoomsListScreen(container) {
  let activeFilter = 'todas';
  let roomsWithStatus = [];

  container.innerHTML = `
    <div class="hp-mobile-shell flex flex-col justify-between">
      <header class="bg-surface-card border-b border-outline-subtle px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm sticky top-0 z-10">
        <h1 class="font-headline text-title-md text-on-surface">Habitaciones e inquilinos</h1>

        <a
          href="#/room-form"
          class="inline-flex items-center justify-center gap-1 bg-primary text-on-primary hover:bg-primary-hover rounded-md px-3 py-2 font-label text-label-sm transition-colors shrink-0"
        >
          + Nueva habitación
        </a>
      </header>

      <main class="flex-1 px-page-margin py-gutter-md pb-28 flex flex-col gap-gutter-md">
        <div role="tablist" aria-label="Filtrar por estado de pago" id="filter-bar" class="flex items-center gap-gutter-sm overflow-x-auto pb-1">
          ${FILTER_OPTIONS.map(
            (opt) => `
              <button
                role="tab"
                type="button"
                data-filter="${opt.key}"
                aria-selected="${opt.key === activeFilter}"
                class="filter-chip inline-flex items-center px-3.5 py-1.5 rounded-full font-label text-label-sm transition-colors cursor-pointer shrink-0 ${
                  opt.key === activeFilter
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-card border border-outline-subtle text-on-surface-muted hover:text-on-surface'
                }"
              >
                ${escapeHtml(opt.label)}
              </button>
            `
          ).join('')}
        </div>

        <section id="rooms-list-container" aria-label="Listado de habitaciones" class="flex flex-col gap-gutter-sm">
          <div class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-lg text-center text-on-surface-muted font-body text-body-md">
            Cargando habitaciones...
          </div>
        </section>

        ${renderFooter('pt-gutter-xs text-center')}
      </main>

      ${renderBottomNav('rooms')}
    </div>
  `;

  const listContainer = container.querySelector('#rooms-list-container');
  const filterChips = container.querySelectorAll('.filter-chip');

  function renderFilteredList() {
    const filtered = roomsWithStatus.filter((item) =>
      matchesFilter(item.status, activeFilter)
    );

    if (roomsWithStatus.length === 0) {
      listContainer.innerHTML = `
        <div class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-lg text-center flex flex-col gap-2">
          <p class="font-label text-label-md text-on-surface">No hay habitaciones registradas</p>
          <p class="font-body text-body-sm text-on-surface-muted">
            Crea tu primera habitación para llevar el control mensual de alquileres.
          </p>
          <a
            href="#/room-form"
            class="mt-1 inline-flex items-center justify-center bg-primary text-on-primary hover:bg-primary-hover rounded-md px-4 py-2 font-label text-label-md self-center"
          >
            + Nueva habitación
          </a>
        </div>
      `;
      return;
    }

    if (filtered.length === 0) {
      listContainer.innerHTML = `
        <div class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-md text-center flex flex-col gap-1">
          <p class="font-label text-label-md text-on-surface">Sin habitaciones en este estado</p>
          <p class="font-body text-body-sm text-on-surface-muted">
            Prueba seleccionando otro filtro arriba.
          </p>
        </div>
      `;
      return;
    }

    listContainer.innerHTML = filtered
      .map((item) => {
        const { room, status } = item;
        const subtitle = room.isOccupied
          ? room.tenantName || 'Sin nombre'
          : 'Libre';
        const dueLabel = room.isOccupied
          ? `Vence el día ${room.dueDay ?? '—'}`
          : 'Disponible';
        const dueClass =
          status === ROOM_STATUS.OVERDUE
            ? 'text-error'
            : 'text-on-surface-muted';
        const priceClass = room.isOccupied
          ? 'text-on-surface'
          : 'text-on-surface-muted';

        return `
          <a
            href="#/room-detail/${encodeURIComponent(room.id)}"
            class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm hover:border-primary/40 transition-colors"
          >
            <div class="flex items-start justify-between gap-2">
              <div class="flex flex-col gap-0.5">
                <h2 class="font-label text-label-lg text-on-surface">${escapeHtml(room.label)}</h2>
                <p class="font-body text-body-md text-on-surface-muted">${escapeHtml(subtitle)}</p>
              </div>
              ${renderStatusBadge(status)}
            </div>

            <div class="pt-gutter-xs border-t border-outline-subtle flex items-center justify-between gap-2">
              <span class="font-body text-body-sm ${dueClass}">${escapeHtml(dueLabel)}</span>
              <span class="font-headline text-title-md ${priceClass} tabular-nums">
                ${escapeHtml(formatCurrencyPEN(room.monthlyRent))}
              </span>
            </div>
          </a>
        `;
      })
      .join('');
  }

  filterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      activeFilter = chip.getAttribute('data-filter') || 'todas';
      filterChips.forEach((other) => {
        const selected = other === chip;
        other.setAttribute('aria-selected', String(selected));
        if (selected) {
          other.classList.add('bg-primary', 'text-on-primary');
          other.classList.remove(
            'bg-surface-card',
            'border',
            'border-outline-subtle',
            'text-on-surface-muted'
          );
        } else {
          other.classList.remove('bg-primary', 'text-on-primary');
          other.classList.add(
            'bg-surface-card',
            'border',
            'border-outline-subtle',
            'text-on-surface-muted'
          );
        }
      });
      renderFilteredList();
    });
  });

  try {
    const [rooms, payments] = await Promise.all([
      listRooms(),
      listUserPayments(),
    ]);
    roomsWithStatus = calculateMonthlySummary(
      rooms,
      payments,
      new Date()
    ).roomsWithStatus;
    renderFilteredList();
  } catch (error) {
    listContainer.innerHTML = `
      <div role="alert" class="bg-error-container text-on-error-container border border-error/25 rounded-lg p-gutter-md">
        <p class="font-label text-label-md">Error al cargar habitaciones</p>
        <p class="font-body text-body-sm">${escapeHtml(error.message)}</p>
      </div>
    `;
  }
}
