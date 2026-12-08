import { renderBottomNav } from '../components/BottomNav.js';
import { escapeHtml, renderBrandLogo } from '../components/dom.js';
import { renderFooter } from '../components/Footer.js';
import { renderStatusBadge } from '../components/StatusBadge.js';
import {
  formatCurrencyPEN,
  formatPeriodLabel,
} from '../domain/formatters.js';
import {
  calculateMonthlySummary,
  ROOM_STATUS,
} from '../domain/statusCalculator.js';
import { logoutUser } from '../services/authService.js';
import { listUserPayments } from '../services/paymentsService.js';
import { listRooms } from '../services/roomsService.js';

function formatAlertTiming(item) {
  if (item.status === ROOM_STATUS.OVERDUE) {
    const overdueDays = Math.abs(item.daysUntilDue);
    return overdueDays === 1
      ? 'Vencido hace 1 día'
      : `Vencido hace ${overdueDays} días`;
  }
  if (item.daysUntilDue === 0) return 'Vence hoy';
  if (item.daysUntilDue === 1) return 'Vence mañana';
  return `Vence en ${item.daysUntilDue} días`;
}

export async function renderDashboardScreen(container) {
  const periodTitle = formatPeriodLabel(new Date());

  container.innerHTML = `
    <div class="hp-mobile-shell flex flex-col justify-between">
      <header class="bg-surface-card border-b border-outline-subtle px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm sticky top-0 z-10">
        <div class="flex items-center gap-gutter-sm">
          <div class="w-9 h-9 rounded-md bg-primary flex items-center justify-center shrink-0">
            ${renderBrandLogo(20)}
          </div>
          <div class="flex flex-col">
            <h1 class="font-headline text-title-md text-on-surface leading-tight">HabitaPay</h1>
            <p class="font-body text-label-sm text-on-surface-muted">${escapeHtml(periodTitle)}</p>
          </div>
        </div>

        <button
          id="logout-btn"
          type="button"
          class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-on-surface-muted hover:text-on-surface hover:bg-surface-tab-track transition-colors cursor-pointer"
        >
          <span class="material-symbols-outlined text-body-md" aria-hidden="true">logout</span>
          <span class="font-label text-label-sm">Cerrar sesión</span>
        </button>
      </header>

      <main id="dashboard-content" class="flex-1 px-page-margin py-gutter-lg pb-28 flex flex-col gap-gutter-lg">
        <div class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-lg text-center text-on-surface-muted font-body text-body-md">
          Cargando resumen mensual...
        </div>
        ${renderFooter()}
      </main>

      ${renderBottomNav('dashboard')}
    </div>
  `;

  container.querySelector('#logout-btn').addEventListener('click', async () => {
    try {
      await logoutUser();
    } catch (error) {
      alert(error.message || 'No se pudo cerrar la sesión.');
    }
  });

  const contentEl = container.querySelector('#dashboard-content');

  try {
    const [rooms, payments] = await Promise.all([
      listRooms(),
      listUserPayments(),
    ]);

    const summary = calculateMonthlySummary(rooms, payments, new Date());

    const alertsHtml =
      summary.alertas.length > 0
        ? summary.alertas
            .map((item) => {
              const isOverdue = item.status === ROOM_STATUS.OVERDUE;
              const timingColor = isOverdue ? 'text-error' : 'text-warning';
              const iconName = isOverdue ? 'error' : 'event_upcoming';
              const titleText = `${item.room.label} — ${
                item.room.tenantName || 'Sin inquilino'
              }`;

              return `
                <a
                  href="#/room-detail/${encodeURIComponent(item.room.id)}"
                  class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm hover:border-primary/40 transition-colors"
                >
                  <div class="flex items-start justify-between gap-2">
                    <div class="flex flex-col gap-gutter-xs">
                      <h3 class="font-label text-label-lg text-on-surface">${escapeHtml(titleText)}</h3>
                      <p class="font-body text-body-sm ${timingColor} flex items-center gap-1">
                        <span class="material-symbols-outlined text-body-sm ${timingColor}" aria-hidden="true">${iconName}</span>
                        <span>${escapeHtml(formatAlertTiming(item))}</span>
                      </p>
                    </div>
                    ${renderStatusBadge(item.status)}
                  </div>

                  <div class="pt-gutter-xs border-t border-outline-subtle flex items-center justify-between">
                    <span class="font-body text-body-sm text-on-surface-muted">Monto mensual</span>
                    <span class="font-headline text-title-md text-on-surface tabular-nums">${escapeHtml(
                      formatCurrencyPEN(item.room.monthlyRent)
                    )}</span>
                  </div>
                </a>
              `;
            })
            .join('')
        : `
          <div class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-md text-center flex flex-col gap-1">
            <p class="font-label text-label-md text-on-surface">
              ${
                rooms.length === 0
                  ? 'Aún no tienes habitaciones registradas'
                  : 'Sin vencimientos próximos ni pagos vencidos'
              }
            </p>
            <p class="font-body text-body-sm text-on-surface-muted">
              ${
                rooms.length === 0
                  ? 'Toca "+ Nueva" para agregar tu primera habitación.'
                  : 'Tus cobros próximos de los siguientes 3 días aparecerán aquí.'
              }
            </p>
          </div>
        `;

    contentEl.innerHTML = `
      <section aria-label="Resumen mensual" class="flex flex-col gap-gutter-sm">
        <div class="grid grid-cols-2 gap-gutter-sm items-stretch">
          <article class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm">
            <div class="flex items-center justify-between gap-2">
              <span class="font-label text-label-sm text-on-surface-muted">Total cobrado</span>
              <span class="w-7 h-7 rounded-sm bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0" aria-hidden="true">
                <span class="material-symbols-outlined text-body-md">check_circle</span>
              </span>
            </div>
            <p class="font-headline text-headline-md text-success tabular-nums">
              ${escapeHtml(formatCurrencyPEN(summary.totalCobrado))}
            </p>
          </article>

          <article class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-sm">
            <div class="flex items-center justify-between gap-2">
              <span class="font-label text-label-sm text-on-surface-muted">Total pendiente</span>
              <span class="w-7 h-7 rounded-sm bg-warning-container text-on-warning-container inline-flex items-center justify-center shrink-0" aria-hidden="true">
                <span class="material-symbols-outlined text-body-md">schedule</span>
              </span>
            </div>
            <p class="font-headline text-headline-md text-warning tabular-nums">
              ${escapeHtml(formatCurrencyPEN(summary.totalPendiente))}
            </p>
          </article>
        </div>

        <div class="grid grid-cols-2 gap-gutter-sm items-stretch">
          <div class="bg-surface-card border border-outline-subtle rounded-md px-2.5 py-2 flex items-center justify-center text-center">
            <span class="font-label text-label-sm text-on-surface">Habitaciones ocupadas: ${summary.ocupadas}</span>
          </div>
          <div class="bg-surface-card border border-outline-subtle rounded-md px-2.5 py-2 flex items-center justify-center text-center">
            <span class="font-label text-label-sm text-on-surface">Habitaciones libres: ${summary.libres}</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="heading-alertas" class="flex flex-col gap-gutter-sm">
        <h2 id="heading-alertas" class="font-headline text-title-md text-on-surface">
          Alertas próximas a vencer
        </h2>
        <div class="flex flex-col gap-gutter-sm">
          ${alertsHtml}
        </div>
      </section>

      ${renderFooter()}
    `;
  } catch (error) {
    contentEl.innerHTML = `
      <div role="alert" class="bg-error-container text-on-error-container border border-error/25 rounded-lg p-gutter-md flex flex-col gap-2">
        <p class="font-label text-label-md">Error al cargar el panel</p>
        <p class="font-body text-body-sm">${escapeHtml(error.message)}</p>
      </div>
      ${renderFooter()}
    `;
  }
}
