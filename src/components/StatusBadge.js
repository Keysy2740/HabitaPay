import { ROOM_STATUS } from '../domain/statusCalculator.js';
import { escapeHtml } from './dom.js';

const BADGE_CLASS_BY_STATUS = {
  [ROOM_STATUS.UP_TO_DATE]: 'hp-badge-al-dia',
  [ROOM_STATUS.PENDING]: 'hp-badge-pendiente',
  [ROOM_STATUS.OVERDUE]: 'hp-badge-vencido',
  [ROOM_STATUS.VACANT]: 'hp-badge-libre',
};

/**
 * Insignia visual semántica para Al día, Pendiente, Vencido y Libre.
 */
export function renderStatusBadge(status) {
  const safeStatus = status || ROOM_STATUS.VACANT;
  const colorClass = BADGE_CLASS_BY_STATUS[safeStatus] || 'hp-badge-libre';
  return `
    <span class="inline-flex items-center px-2.5 py-1 rounded-full shrink-0 font-label text-label-sm ${colorClass}">
      ${escapeHtml(safeStatus)}
    </span>
  `;
}
