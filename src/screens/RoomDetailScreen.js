import {
  copyTextToClipboard,
  escapeHtml,
} from '../components/dom.js';
import { renderFooter } from '../components/Footer.js';
import { renderStatusBadge } from '../components/StatusBadge.js';
import {
  buildPaymentReceiptText,
  buildPeriodOptions,
  buildWhatsAppShareUrl,
  formatCurrencyPEN,
  formatDateES,
  formatPeriodLabel,
  getTodayISO,
  suggestNextUnpaidPeriod,
} from '../domain/formatters.js';
import { calculateRoomStatus } from '../domain/statusCalculator.js';
import {
  createPayment,
  deletePayment,
  listRoomPayments,
} from '../services/paymentsService.js';
import { getRoomById } from '../services/roomsService.js';
import { ALLOWED_PAYMENT_METHODS } from '../services/serviceHelpers.js';

function renderBoucherCard(payment, room) {
  if (!payment) return '';
  const receiptText = buildPaymentReceiptText(payment, room);
  const whatsappUrl = buildWhatsAppShareUrl(
    receiptText,
    room?.tenantPhone || ''
  );

  return `
    <section
      id="payment-boucher-card"
      aria-labelledby="heading-boucher"
      class="bg-primary-tint border border-primary/25 rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm"
    >
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="material-symbols-outlined text-title-md text-primary shrink-0" aria-hidden="true">receipt_long</span>
          <h2 id="heading-boucher" class="font-headline text-title-md text-on-surface truncate">
            Comprobante de pago
          </h2>
        </div>
        <button
          id="close-boucher-btn"
          type="button"
          class="px-2 py-1 rounded-sm text-label-sm font-label text-on-surface-muted hover:text-on-surface hover:bg-surface-card transition-colors cursor-pointer shrink-0"
        >
          Cerrar
        </button>
      </div>

      <pre class="bg-surface-card border border-outline-subtle rounded-md p-3 font-body text-body-sm text-on-surface whitespace-pre-wrap break-words leading-relaxed">${escapeHtml(
        receiptText
      )}</pre>

      <div class="grid grid-cols-2 gap-gutter-sm">
        <button
          id="copy-boucher-btn"
          type="button"
          class="inline-flex items-center justify-center gap-1.5 bg-surface-card text-on-surface border border-outline hover:bg-surface-tab-track rounded-md px-3 py-2.5 font-label text-label-sm transition-colors cursor-pointer"
        >
          <span class="material-symbols-outlined text-body-md shrink-0" aria-hidden="true">content_copy</span>
          <span id="copy-boucher-label">Copiar mensaje</span>
        </button>

        <a
          id="whatsapp-boucher-link"
          href="${escapeHtml(whatsappUrl)}"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center justify-center gap-1.5 bg-primary text-on-primary hover:bg-primary-hover rounded-md px-3 py-2.5 font-label text-label-sm transition-colors text-center"
        >
          <span class="material-symbols-outlined text-body-md shrink-0" aria-hidden="true">share</span>
          <span>WhatsApp</span>
        </a>
      </div>
    </section>
  `;
}

export async function renderRoomDetailScreen(container, roomId) {
  container.innerHTML = `
    <div class="hp-mobile-shell flex flex-col justify-between">
      <header class="bg-surface-card border-b border-outline-subtle px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm sticky top-0 z-10">
        <a
          href="#/rooms"
          class="inline-flex items-center gap-1 px-2 py-1.5 -ml-2 rounded-sm text-on-surface-muted hover:text-on-surface hover:bg-surface-tab-track transition-colors shrink-0"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
          <span class="font-label text-label-md">Volver</span>
        </a>

        <h1 id="detail-room-title" class="font-headline text-title-md text-on-surface truncate">Habitación</h1>

        <a
          id="edit-room-link"
          href="#/room-form/${encodeURIComponent(roomId)}"
          class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-outline-subtle text-on-surface hover:bg-surface-tab-track transition-colors shrink-0 font-label text-label-sm"
        >
          Editar
        </a>
      </header>

      <main id="detail-main" class="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        <div class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-lg text-center text-on-surface-muted font-body text-body-md">
          Cargando detalle de habitación...
        </div>
        ${renderFooter('pt-gutter-xs pb-gutter-sm text-center')}
      </main>
    </div>
  `;

  const titleEl = container.querySelector('#detail-room-title');
  const mainEl = container.querySelector('#detail-main');

  let room = null;
  let payments = [];
  let feedbackMessage = '';
  let feedbackErrorMessage = '';
  let activeBoucherPayment = null;
  let pendingDeletePaymentId = null;
  let deletingPaymentId = null;
  let lastRegisteredPeriod = null;

  async function loadAndRender() {
    try {
      const [loadedRoom, loadedPayments] = await Promise.all([
        getRoomById(roomId),
        listRoomPayments(roomId),
      ]);

      room = loadedRoom;
      payments = loadedPayments;

      if (
        activeBoucherPayment &&
        !payments.some((item) => item.id === activeBoucherPayment.id)
      ) {
        activeBoucherPayment = null;
      }

      if (!room) {
        mainEl.innerHTML = `
          <div class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-lg text-center flex flex-col gap-3">
            <p class="font-label text-label-lg text-on-surface">Habitación no encontrada</p>
            <a href="#/rooms" class="inline-flex items-center justify-center bg-primary text-on-primary rounded-md px-4 py-2.5 font-label text-label-md self-center">
              Volver al listado
            </a>
          </div>
          ${renderFooter('pt-gutter-xs pb-gutter-sm text-center')}
        `;
        return;
      }

      titleEl.textContent = room.label || 'Habitación';
      renderDetailBody();
    } catch (error) {
      mainEl.innerHTML = `
        <div role="alert" class="bg-error-container text-on-error-container border border-error/25 rounded-lg p-gutter-md">
          <p class="font-label text-label-md">Error al cargar la habitación</p>
          <p class="font-body text-body-sm">${escapeHtml(error.message)}</p>
        </div>
        ${renderFooter('pt-gutter-xs pb-gutter-sm text-center')}
      `;
    }
  }

  function renderDetailBody() {
    const statusInfo = calculateRoomStatus(room, payments, new Date());
    const periodOptions = buildPeriodOptions(
      new Date(),
      payments.map((p) => p.period),
      room.startDate
    );
    const suggestedPeriod = suggestNextUnpaidPeriod(
      periodOptions,
      payments,
      new Date(),
      lastRegisteredPeriod
    );
    let selectedMethod = 'Yape/Plin';
    let isSubmitting = false;

    const feedbackBannerHtml = feedbackMessage
      ? `
        <div role="status" class="flex items-start gap-2 bg-success-container text-on-success-container rounded-md px-3.5 py-2.5">
          <span class="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">check_circle</span>
          <span class="font-body text-body-sm">${escapeHtml(feedbackMessage)}</span>
        </div>
      `
      : '';

    const feedbackErrorBannerHtml = feedbackErrorMessage
      ? `
        <div role="alert" class="flex items-start gap-2 bg-error-container text-on-error-container border border-error/25 rounded-md px-3.5 py-2.5">
          <span class="material-symbols-outlined text-title-md text-error shrink-0" aria-hidden="true">error</span>
          <span class="font-body text-body-sm">${escapeHtml(feedbackErrorMessage)}</span>
        </div>
      `
      : '';

    const boucherHtml = renderBoucherCard(activeBoucherPayment, room);

    const historyHtml =
      payments.length > 0
        ? payments
            .map((payment) => {
              const isConfirmingDelete = pendingDeletePaymentId === payment.id;
              const isDeletingThis = deletingPaymentId === payment.id;

              return `
                <article class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-xs">
                  <div class="flex items-start justify-between gap-2">
                    <div class="flex flex-col min-w-0">
                      <span class="font-label text-label-md text-on-surface">${escapeHtml(
                        formatPeriodLabel(payment.period)
                      )}</span>
                      <span class="font-body text-body-sm text-on-surface-muted tabular-nums">
                        ${escapeHtml(formatDateES(payment.paidAt))} · ${escapeHtml(
                payment.method
              )}
                      </span>
                    </div>
                    <span class="font-headline text-title-md text-success tabular-nums shrink-0">
                      ${escapeHtml(formatCurrencyPEN(payment.amount))}
                    </span>
                  </div>
                  ${
                    payment.note
                      ? `<p class="font-body text-body-sm text-on-surface-muted pt-1 border-t border-outline-subtle">${escapeHtml(
                          payment.note
                        )}</p>`
                      : ''
                  }

                  <div class="pt-2 mt-1 border-t border-outline-subtle flex items-center justify-end gap-2">
                    <button
                      type="button"
                      data-payment-id="${escapeHtml(payment.id)}"
                      class="boucher-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-primary/30 bg-primary-tint text-primary hover:bg-primary/10 font-label text-label-sm transition-colors cursor-pointer"
                    >
                      <span class="material-symbols-outlined text-body-sm" aria-hidden="true">receipt_long</span>
                      <span>Boucher</span>
                    </button>

                    <button
                      type="button"
                      data-payment-id="${escapeHtml(payment.id)}"
                      class="delete-payment-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-error/30 text-error hover:bg-error-badge-bg font-label text-label-sm transition-colors cursor-pointer"
                    >
                      <span class="material-symbols-outlined text-body-sm" aria-hidden="true">delete</span>
                      <span>Eliminar</span>
                    </button>
                  </div>

                  ${
                    isConfirmingDelete
                      ? `
                        <div
                          role="alertdialog"
                          aria-label="Confirmar eliminación de pago"
                          class="mt-1 bg-error-container text-on-error-container border border-error/25 rounded-md p-3 flex flex-col gap-2"
                        >
                          <p class="font-body text-body-sm">
                            ¿Eliminar este pago de <strong>${escapeHtml(
                              formatCurrencyPEN(payment.amount)
                            )}</strong> (${escapeHtml(
                          formatPeriodLabel(payment.period)
                        )})? Se recalcularán el estado y los totales en S/.
                          </p>
                          <div class="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              data-payment-id="${escapeHtml(payment.id)}"
                              ${isDeletingThis ? 'disabled' : ''}
                              class="cancel-delete-btn py-1.5 px-2.5 rounded-sm bg-surface-card text-on-surface border border-outline font-label text-label-sm cursor-pointer disabled:opacity-60"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              data-payment-id="${escapeHtml(payment.id)}"
                              ${isDeletingThis ? 'disabled' : ''}
                              class="confirm-delete-btn py-1.5 px-2.5 rounded-sm bg-error text-on-error font-label text-label-sm cursor-pointer disabled:opacity-60"
                            >
                              ${isDeletingThis ? 'Eliminando...' : 'Sí, eliminar'}
                            </button>
                          </div>
                        </div>
                      `
                      : ''
                  }
                </article>
              `;
            })
            .join('')
        : `
          <div class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-md text-center">
            <p class="font-body text-body-sm text-on-surface-muted">
              Aún no hay pagos registrados para esta habitación.
            </p>
          </div>
        `;

    const paymentFormSection = room.isOccupied
      ? `
        <section aria-labelledby="heading-registrar-pago" class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-md">
          <h2 id="heading-registrar-pago" class="font-headline text-title-md text-on-surface">
            Registrar pago mensual
          </h2>

          <form id="payment-form" class="flex flex-col gap-gutter-md" novalidate>
            <div class="grid grid-cols-2 gap-gutter-sm">
              <label class="flex flex-col gap-gutter-xs w-full">
                <span class="font-label text-label-sm text-on-surface">Periodo</span>
                <select
                  id="input-period"
                  class="w-full bg-surface-card text-on-surface border border-outline rounded-md px-3 py-2 font-body text-body-md focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  ${periodOptions
                    .map(
                      (opt) =>
                        `<option value="${escapeHtml(opt.key)}" ${
                          opt.key === suggestedPeriod ? 'selected' : ''
                        }>${escapeHtml(opt.label)}</option>`
                    )
                    .join('')}
                </select>
              </label>

              <label class="flex flex-col gap-gutter-xs w-full">
                <span class="font-label text-label-sm text-on-surface">Monto</span>
                <div class="relative flex items-center">
                  <span aria-hidden="true" class="font-label text-label-md text-on-surface-muted absolute left-3 pointer-events-none">S/</span>
                  <input
                    id="input-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value="${escapeHtml(Number(room.monthlyRent || 0).toFixed(2))}"
                    inputmode="decimal"
                    class="w-full bg-surface-card text-on-surface border border-outline rounded-md pl-8 pr-3 py-2 font-body text-body-md tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </label>
            </div>

            <div
              id="duplicate-warning"
              class="hidden items-start gap-2 bg-warning-container text-on-warning-container rounded-md px-3 py-2 font-body text-body-sm"
            >
              <span class="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">info</span>
              <span id="duplicate-warning-text"></span>
            </div>

            <label class="flex flex-col gap-gutter-xs w-full">
              <span class="font-label text-label-sm text-on-surface">Fecha de pago</span>
              <input
                id="input-payment-date"
                type="date"
                value="${escapeHtml(getTodayISO())}"
                class="w-full bg-surface-card text-on-surface border border-outline rounded-md px-3 py-2 font-body text-body-md tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </label>

            <div class="flex flex-col gap-gutter-xs w-full">
              <span id="method-label" class="font-label text-label-sm text-on-surface">Método de pago</span>
              <div role="radiogroup" aria-labelledby="method-label" class="grid grid-cols-3 gap-1.5">
                ${ALLOWED_PAYMENT_METHODS.map((method) => {
                  const active = method === selectedMethod;
                  return `
                    <button
                      type="button"
                      role="radio"
                      data-method="${escapeHtml(method)}"
                      aria-checked="${active}"
                      class="method-btn py-2 px-2 rounded-md border font-label text-label-sm transition-colors cursor-pointer text-center ${
                        active
                          ? 'border-primary bg-primary-tint text-primary'
                          : 'border-outline-subtle bg-surface-card text-on-surface-muted hover:text-on-surface'
                      }"
                    >
                      ${escapeHtml(method)}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <label class="flex flex-col gap-gutter-xs w-full">
              <span class="font-label text-label-sm text-on-surface">Nota (opcional)</span>
              <input
                id="input-note"
                type="text"
                placeholder="Ej. Pago puntual por Yape"
                class="w-full bg-surface-card text-on-surface placeholder:text-on-surface-muted/60 border border-outline rounded-md px-3 py-2 font-body text-body-md focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </label>

            <div
              id="payment-error-box"
              role="alert"
              class="hidden items-start gap-2 bg-error-container text-on-error-container border border-error/25 rounded-md px-3 py-2"
            >
              <span class="material-symbols-outlined text-title-md text-error shrink-0" aria-hidden="true">error</span>
              <span id="payment-error-text" class="font-body text-body-sm"></span>
            </div>

            <button
              id="submit-payment-btn"
              type="submit"
              class="w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary hover:bg-primary-hover rounded-md px-5 py-3 font-label text-label-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              Registrar pago
            </button>
          </form>
        </section>
      `
      : `
        <section class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm text-center">
          <p class="font-label text-label-md text-on-surface">Habitación actualmente libre</p>
          <p class="font-body text-body-sm text-on-surface-muted">
            Asigna un inquilino y contrato para comenzar a registrar pagos mensuales.
          </p>
          <a
            href="#/room-form/${encodeURIComponent(room.id)}"
            class="inline-flex items-center justify-center bg-primary text-on-primary hover:bg-primary-hover rounded-md px-4 py-2.5 font-label text-label-md self-center"
          >
            Asignar inquilino
          </a>
        </section>
      `;

    mainEl.innerHTML = `
      <section aria-label="Datos del contrato" class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-md">
        <div class="flex items-start justify-between gap-2">
          <div class="flex flex-col gap-0.5">
            <h2 class="font-headline text-headline-md text-on-surface">
              ${escapeHtml(room.isOccupied ? room.tenantName || 'Sin nombre' : 'Habitación libre')}
            </h2>
            ${
              room.isOccupied && room.tenantPhone
                ? `
                  <a
                    href="tel:${escapeHtml(room.tenantPhone)}"
                    class="font-body text-body-sm text-accent-link-text hover:underline flex items-center gap-1.5 tabular-nums"
                  >
                    <span class="material-symbols-outlined text-body-sm" aria-hidden="true">call</span>
                    <span>${escapeHtml(room.tenantPhone)}</span>
                  </a>
                `
                : `<p class="font-body text-body-sm text-on-surface-muted">Sin inquilino asignado</p>`
            }
          </div>
          ${renderStatusBadge(statusInfo.status)}
        </div>

        <div class="grid grid-cols-3 gap-gutter-sm pt-gutter-sm border-t border-outline-subtle">
          <div class="flex flex-col gap-0.5">
            <span class="font-label text-label-sm text-on-surface-muted">Renta mensual</span>
            <span class="font-headline text-label-lg text-on-surface tabular-nums">${escapeHtml(
              formatCurrencyPEN(room.monthlyRent)
            )}</span>
          </div>
          <div class="flex flex-col gap-0.5">
            <span class="font-label text-label-sm text-on-surface-muted">Vencimiento</span>
            <span class="font-label text-label-md text-on-surface">${
              room.isOccupied && room.dueDay ? `Día ${escapeHtml(room.dueDay)}` : '—'
            }</span>
          </div>
          <div class="flex flex-col gap-0.5">
            <span class="font-label text-label-sm text-on-surface-muted">Inicio</span>
            <span class="font-label text-label-md text-on-surface tabular-nums">${escapeHtml(
              room.isOccupied ? formatDateES(room.startDate) : '—'
            )}</span>
          </div>
        </div>
      </section>

      ${feedbackBannerHtml}
      ${feedbackErrorBannerHtml}
      ${boucherHtml}
      ${paymentFormSection}

      <section aria-labelledby="heading-historial" class="flex flex-col gap-gutter-sm">
        <h2 id="heading-historial" class="font-headline text-title-md text-on-surface">
          Historial de pagos
        </h2>
        <div class="flex flex-col gap-gutter-sm">
          ${historyHtml}
        </div>
      </section>

      ${renderFooter('pt-gutter-xs pb-gutter-sm text-center')}
    `;

    // Eventos del boucher activo (copiar / cerrar)
    if (activeBoucherPayment) {
      const closeBoucherBtn = mainEl.querySelector('#close-boucher-btn');
      const copyBoucherBtn = mainEl.querySelector('#copy-boucher-btn');
      const copyBoucherLabel = mainEl.querySelector('#copy-boucher-label');

      closeBoucherBtn?.addEventListener('click', () => {
        activeBoucherPayment = null;
        renderDetailBody();
      });

      copyBoucherBtn?.addEventListener('click', async () => {
        try {
          await copyTextToClipboard(
            buildPaymentReceiptText(activeBoucherPayment, room)
          );
          if (copyBoucherLabel) {
            copyBoucherLabel.textContent = '¡Copiado!';
            setTimeout(() => {
              if (copyBoucherLabel.isConnected) {
                copyBoucherLabel.textContent = 'Copiar mensaje';
              }
            }, 2000);
          }
        } catch (error) {
          feedbackErrorMessage =
            error.message || 'No se pudo copiar el comprobante.';
          renderDetailBody();
        }
      });
    }

    // Eventos en tarjetas del historial (boucher y eliminar con confirmación)
    mainEl.querySelectorAll('.boucher-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-payment-id');
        const found = payments.find((item) => item.id === targetId);
        if (!found) return;
        activeBoucherPayment = found;
        pendingDeletePaymentId = null;
        feedbackErrorMessage = '';
        renderDetailBody();
        mainEl
          .querySelector('#payment-boucher-card')
          ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });

    mainEl.querySelectorAll('.delete-payment-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-payment-id');
        pendingDeletePaymentId =
          pendingDeletePaymentId === targetId ? null : targetId;
        feedbackErrorMessage = '';
        renderDetailBody();
      });
    });

    mainEl.querySelectorAll('.cancel-delete-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        pendingDeletePaymentId = null;
        renderDetailBody();
      });
    });

    mainEl.querySelectorAll('.confirm-delete-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const targetId = btn.getAttribute('data-payment-id');
        if (!targetId || deletingPaymentId) return;

        deletingPaymentId = targetId;
        feedbackMessage = '';
        feedbackErrorMessage = '';
        renderDetailBody();

        try {
          await deletePayment(targetId);
          if (activeBoucherPayment?.id === targetId) {
            activeBoucherPayment = null;
          }
          lastRegisteredPeriod = null;
          pendingDeletePaymentId = null;
          deletingPaymentId = null;
          feedbackMessage =
            'Pago eliminado. Se recalcularon el estado y los totales en S/.';
          await loadAndRender();
        } catch (error) {
          deletingPaymentId = null;
          feedbackErrorMessage =
            error.message || 'No se pudo eliminar el pago.';
          renderDetailBody();
        }
      });
    });

    if (!room.isOccupied) return;

    const periodSelect = mainEl.querySelector('#input-period');
    const amountInput = mainEl.querySelector('#input-amount');
    const dateInput = mainEl.querySelector('#input-payment-date');
    const noteInput = mainEl.querySelector('#input-note');
    const methodBtns = mainEl.querySelectorAll('.method-btn');
    const duplicateWarning = mainEl.querySelector('#duplicate-warning');
    const duplicateWarningText = mainEl.querySelector('#duplicate-warning-text');
    const errorBox = mainEl.querySelector('#payment-error-box');
    const errorText = mainEl.querySelector('#payment-error-text');
    const submitBtn = mainEl.querySelector('#submit-payment-btn');
    const paymentForm = mainEl.querySelector('#payment-form');

    function syncDuplicateWarning() {
      const selectedPeriod = periodSelect.value;
      const alreadyPaid = payments.some((p) => p.period === selectedPeriod);
      if (alreadyPaid) {
        duplicateWarningText.textContent = `Ya existe un pago registrado para ${formatPeriodLabel(
          selectedPeriod
        )}. Puedes cambiar el periodo o confirmar si deseas agregar otro registro.`;
        duplicateWarning.classList.remove('hidden');
        duplicateWarning.classList.add('flex');
      } else {
        duplicateWarning.classList.add('hidden');
        duplicateWarning.classList.remove('flex');
      }
    }

    syncDuplicateWarning();
    periodSelect.addEventListener('change', syncDuplicateWarning);

    methodBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedMethod = btn.getAttribute('data-method') || 'Efectivo';
        methodBtns.forEach((other) => {
          const active = other === btn;
          other.setAttribute('aria-checked', String(active));
          if (active) {
            other.classList.add('border-primary', 'bg-primary-tint', 'text-primary');
            other.classList.remove(
              'border-outline-subtle',
              'bg-surface-card',
              'text-on-surface-muted'
            );
          } else {
            other.classList.remove('border-primary', 'bg-primary-tint', 'text-primary');
            other.classList.add(
              'border-outline-subtle',
              'bg-surface-card',
              'text-on-surface-muted'
            );
          }
        });
      });
    });

    paymentForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (isSubmitting) return;
      errorBox.classList.add('hidden');
      errorBox.classList.remove('flex');

      isSubmitting = true;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Registrando pago...';

      try {
        const createdPayment = await createPayment({
          roomId: room.id,
          roomLabel: room.label,
          tenantName: room.tenantName || '',
          period: periodSelect.value,
          amount: amountInput.value,
          paidAt: dateInput.value,
          method: selectedMethod,
          note: noteInput.value,
        });

        activeBoucherPayment = createdPayment;
        lastRegisteredPeriod = createdPayment.period;
        pendingDeletePaymentId = null;
        feedbackErrorMessage = '';
        feedbackMessage = `Pago de ${formatPeriodLabel(
          periodSelect.value
        )} registrado correctamente.`;
        await loadAndRender();
      } catch (error) {
        errorText.textContent = error.message || 'No se pudo registrar el pago.';
        errorBox.classList.remove('hidden');
        errorBox.classList.add('flex');
        isSubmitting = false;
        submitBtn.disabled = false;
        submitBtn.textContent = 'Registrar pago';
      }
    });
  }

  await loadAndRender();
}
