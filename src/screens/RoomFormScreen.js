import { escapeHtml } from '../components/dom.js';
import { renderFooter } from '../components/Footer.js';
import { getTodayISO } from '../domain/formatters.js';
import {
  createRoom,
  getRoomById,
  updateRoom,
} from '../services/roomsService.js';

export async function renderRoomFormScreen(container, roomId = null) {
  const isEdit = Boolean(roomId);
  const backHash = isEdit
    ? `#/room-detail/${encodeURIComponent(roomId)}`
    : '#/rooms';

  container.innerHTML = `
    <div class="hp-mobile-shell flex flex-col justify-between">
      <header class="bg-surface-card border-b border-outline-subtle px-page-margin py-gutter-md flex items-center gap-gutter-sm sticky top-0 z-10">
        <a
          href="${backHash}"
          class="inline-flex items-center gap-1 px-2 py-1.5 -ml-2 rounded-sm text-on-surface-muted hover:text-on-surface hover:bg-surface-tab-track transition-colors shrink-0"
        >
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
          <span class="font-label text-label-md">Volver</span>
        </a>

        <h1 class="font-headline text-title-md text-on-surface">
          ${isEdit ? 'Editar habitación y contrato' : 'Nueva habitación y contrato'}
        </h1>
      </header>

      <main id="form-main" class="flex-1 px-page-margin py-gutter-lg flex flex-col justify-between gap-gutter-lg">
        <div class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-lg text-center text-on-surface-muted font-body text-body-md">
          ${isEdit ? 'Cargando datos de la habitación...' : 'Preparando formulario...'}
        </div>
        ${renderFooter('pb-gutter-sm text-center')}
      </main>
    </div>
  `;

  const mainEl = container.querySelector('#form-main');
  let initialData = {
    label: '',
    isOccupied: true,
    tenantName: '',
    tenantPhone: '',
    monthlyRent: '',
    dueDay: '',
    startDate: getTodayISO(),
  };

  if (isEdit) {
    try {
      const existing = await getRoomById(roomId);
      if (!existing) {
        mainEl.innerHTML = `
          <div class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-lg text-center flex flex-col gap-3">
            <p class="font-label text-label-lg text-on-surface">Habitación no encontrada</p>
            <a href="#/rooms" class="inline-flex items-center justify-center bg-primary text-on-primary rounded-md px-4 py-2.5 font-label text-label-md self-center">
              Volver a habitaciones
            </a>
          </div>
          ${renderFooter('pb-gutter-sm text-center')}
        `;
        return;
      }
      initialData = {
        label: existing.label || '',
        isOccupied: Boolean(existing.isOccupied),
        tenantName: existing.tenantName || '',
        tenantPhone: existing.tenantPhone || '',
        monthlyRent:
          existing.monthlyRent !== undefined && existing.monthlyRent !== null
            ? String(existing.monthlyRent)
            : '',
        dueDay:
          existing.dueDay !== undefined && existing.dueDay !== null
            ? String(existing.dueDay)
            : '',
        startDate: existing.startDate || getTodayISO(),
      };
    } catch (error) {
      mainEl.innerHTML = `
        <div role="alert" class="bg-error-container text-on-error-container border border-error/25 rounded-lg p-gutter-md">
          <p class="font-label text-label-md">Error al cargar</p>
          <p class="font-body text-body-sm">${escapeHtml(error.message)}</p>
        </div>
        ${renderFooter('pb-gutter-sm text-center')}
      `;
      return;
    }
  }

  let isOccupied = initialData.isOccupied;
  let isSaving = false;

  mainEl.innerHTML = `
    <section class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-lg shadow-sm">
      <form id="room-form" class="flex flex-col gap-gutter-md" novalidate>
        <label class="flex flex-col gap-gutter-xs w-full">
          <span class="font-label text-label-md text-on-surface">Etiqueta de habitación / unidad</span>
          <input
            id="input-unit"
            type="text"
            value="${escapeHtml(initialData.label)}"
            placeholder="Ej. Habitación 101"
            class="w-full bg-surface-card text-on-surface placeholder:text-on-surface-muted/60 border border-outline rounded-md px-3.5 py-2.5 font-body text-body-md focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>

        <div class="flex flex-col gap-gutter-xs w-full">
          <span id="status-label" class="font-label text-label-md text-on-surface">Estado de la habitación</span>
          <div role="radiogroup" aria-labelledby="status-label" class="grid grid-cols-2 gap-1 p-1 bg-surface-tab-track rounded-md">
            <button
              type="button"
              role="radio"
              id="status-ocupada"
              aria-checked="${isOccupied}"
              class="py-2 px-3 rounded-sm font-label text-label-md transition-colors cursor-pointer ${
                isOccupied
                  ? 'bg-surface-card text-on-surface shadow-sm'
                  : 'text-on-surface-muted hover:text-on-surface'
              }"
            >
              Ocupada
            </button>
            <button
              type="button"
              role="radio"
              id="status-libre"
              aria-checked="${!isOccupied}"
              class="py-2 px-3 rounded-sm font-label text-label-md transition-colors cursor-pointer ${
                !isOccupied
                  ? 'bg-surface-card text-on-surface shadow-sm'
                  : 'text-on-surface-muted hover:text-on-surface'
              }"
            >
              Libre
            </button>
          </div>
        </div>

        <div id="tenant-fields" class="flex flex-col gap-gutter-md">
          <label class="flex flex-col gap-gutter-xs w-full">
            <span class="font-label text-label-md text-on-surface">Nombre del inquilino</span>
            <input
              id="input-tenant"
              type="text"
              value="${escapeHtml(initialData.tenantName)}"
              placeholder="Ej. Lucía Fernández"
              class="w-full bg-surface-card text-on-surface placeholder:text-on-surface-muted/60 border border-outline rounded-md px-3.5 py-2.5 font-body text-body-md focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-surface-tab-track disabled:text-on-surface-muted"
            />
          </label>

          <label class="flex flex-col gap-gutter-xs w-full">
            <span class="font-label text-label-md text-on-surface">Teléfono</span>
            <input
              id="input-phone"
              type="tel"
              inputmode="numeric"
              value="${escapeHtml(initialData.tenantPhone)}"
              placeholder="Ej. 984512309"
              class="w-full bg-surface-card text-on-surface placeholder:text-on-surface-muted/60 border border-outline rounded-md px-3.5 py-2.5 font-body text-body-md tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-surface-tab-track disabled:text-on-surface-muted"
            />
          </label>
        </div>

        <label class="flex flex-col gap-gutter-xs w-full">
          <span class="font-label text-label-md text-on-surface">Renta mensual (S/)</span>
          <div class="relative flex items-center">
            <span aria-hidden="true" class="font-label text-label-md text-on-surface-muted absolute left-3.5 pointer-events-none">S/</span>
            <input
              id="input-rent"
              type="number"
              step="0.01"
              min="0"
              inputmode="decimal"
              value="${escapeHtml(initialData.monthlyRent)}"
              placeholder="450.00"
              class="w-full bg-surface-card text-on-surface placeholder:text-on-surface-muted/60 border border-outline rounded-md pl-9 pr-3.5 py-2.5 font-body text-body-md tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </label>

        <div id="contract-fields" class="flex flex-col gap-gutter-md">
          <label class="flex flex-col gap-gutter-xs w-full">
            <span class="font-label text-label-md text-on-surface">Día de vencimiento mensual (1-31)</span>
            <input
              id="input-due-day"
              type="number"
              min="1"
              max="31"
              inputmode="numeric"
              value="${escapeHtml(initialData.dueDay)}"
              placeholder="Ej. 5"
              class="w-full bg-surface-card text-on-surface placeholder:text-on-surface-muted/60 border border-outline rounded-md px-3.5 py-2.5 font-body text-body-md tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-surface-tab-track disabled:text-on-surface-muted"
            />
          </label>

          <label class="flex flex-col gap-gutter-xs w-full">
            <span class="font-label text-label-md text-on-surface">Fecha de inicio del contrato</span>
            <input
              id="input-start-date"
              type="date"
              value="${escapeHtml(initialData.startDate)}"
              class="w-full bg-surface-card text-on-surface border border-outline rounded-md px-3.5 py-2.5 font-body text-body-md tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-surface-tab-track disabled:text-on-surface-muted"
            />
          </label>
        </div>

        <div
          id="room-form-error"
          role="alert"
          class="hidden items-start gap-2.5 bg-error-container text-on-error-container border border-error/25 rounded-md px-3.5 py-2.5"
        >
          <span class="material-symbols-outlined text-title-md text-error shrink-0 mt-0.5" aria-hidden="true">error</span>
          <span id="room-form-error-text" class="font-body text-body-sm"></span>
        </div>

        <div class="pt-gutter-sm flex flex-col gap-gutter-sm">
          <button
            id="save-room-btn"
            type="submit"
            class="w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary hover:bg-primary-hover rounded-md px-5 py-3 font-label text-label-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            ${isEdit ? 'Guardar cambios' : 'Guardar habitación'}
          </button>

          <a
            href="${backHash}"
            class="w-full inline-flex items-center justify-center gap-2 bg-surface-card text-on-surface border border-outline hover:bg-surface-tab-track rounded-md px-5 py-3 font-label text-label-lg transition-colors"
          >
            Cancelar
          </a>
        </div>
      </form>
    </section>

    ${renderFooter('pb-gutter-sm text-center')}
  `;

  const form = mainEl.querySelector('#room-form');
  const unitInput = mainEl.querySelector('#input-unit');
  const btnOcupada = mainEl.querySelector('#status-ocupada');
  const btnLibre = mainEl.querySelector('#status-libre');
  const tenantInput = mainEl.querySelector('#input-tenant');
  const phoneInput = mainEl.querySelector('#input-phone');
  const rentInput = mainEl.querySelector('#input-rent');
  const dueDayInput = mainEl.querySelector('#input-due-day');
  const startDateInput = mainEl.querySelector('#input-start-date');
  const tenantFields = mainEl.querySelector('#tenant-fields');
  const contractFields = mainEl.querySelector('#contract-fields');
  const errorBox = mainEl.querySelector('#room-form-error');
  const errorText = mainEl.querySelector('#room-form-error-text');
  const saveBtn = mainEl.querySelector('#save-room-btn');

  function syncOccupiedUI() {
    btnOcupada.setAttribute('aria-checked', String(isOccupied));
    btnLibre.setAttribute('aria-checked', String(!isOccupied));

    if (isOccupied) {
      btnOcupada.classList.add('bg-surface-card', 'text-on-surface', 'shadow-sm');
      btnOcupada.classList.remove('text-on-surface-muted');
      btnLibre.classList.remove('bg-surface-card', 'text-on-surface', 'shadow-sm');
      btnLibre.classList.add('text-on-surface-muted');
      tenantFields.classList.remove('opacity-50');
      contractFields.classList.remove('opacity-50');
    } else {
      btnLibre.classList.add('bg-surface-card', 'text-on-surface', 'shadow-sm');
      btnLibre.classList.remove('text-on-surface-muted');
      btnOcupada.classList.remove('bg-surface-card', 'text-on-surface', 'shadow-sm');
      btnOcupada.classList.add('text-on-surface-muted');
      tenantFields.classList.add('opacity-50');
      contractFields.classList.add('opacity-50');
    }

    tenantInput.disabled = !isOccupied;
    phoneInput.disabled = !isOccupied;
    dueDayInput.disabled = !isOccupied;
    startDateInput.disabled = !isOccupied;
  }

  function showError(message) {
    errorText.textContent = message;
    errorBox.classList.remove('hidden');
    errorBox.classList.add('flex');
  }

  function clearError() {
    errorBox.classList.add('hidden');
    errorBox.classList.remove('flex');
  }

  syncOccupiedUI();
  btnOcupada.addEventListener('click', () => {
    isOccupied = true;
    clearError();
    syncOccupiedUI();
  });
  btnLibre.addEventListener('click', () => {
    isOccupied = false;
    clearError();
    syncOccupiedUI();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSaving) return;
    clearError();

    const payload = {
      label: unitInput.value,
      isOccupied,
      tenantName: tenantInput.value,
      tenantPhone: phoneInput.value,
      monthlyRent: rentInput.value,
      dueDay: dueDayInput.value,
      startDate: startDateInput.value,
    };

    isSaving = true;
    saveBtn.disabled = true;
    saveBtn.textContent = 'Guardando...';

    try {
      if (isEdit) {
        await updateRoom(roomId, payload);
        window.location.hash = `#/room-detail/${encodeURIComponent(roomId)}`;
      } else {
        await createRoom(payload);
        window.location.hash = '#/rooms';
      }
    } catch (error) {
      showError(error.message || 'No se pudo guardar la habitación.');
      isSaving = false;
      saveBtn.disabled = false;
      saveBtn.textContent = isEdit ? 'Guardar cambios' : 'Guardar habitación';
    }
  });
}
