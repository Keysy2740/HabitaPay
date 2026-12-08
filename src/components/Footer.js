export const ACADEMIC_FOOTER_TEXT =
  'HabitaPay — Programación Móvil EPISeI - UTEA';

/**
 * Pie de página académico obligatorio en todas las pantallas.
 */
export function renderFooter(extraClasses = 'pt-gutter-sm text-center') {
  return `
    <footer class="${extraClasses}">
      <p class="font-label text-label-sm text-on-surface-muted">
        ${ACADEMIC_FOOTER_TEXT}
      </p>
    </footer>
  `;
}
