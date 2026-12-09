const ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escapa caracteres HTML para evitar inyección al interpolar datos de usuario.
 */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPE_MAP[char]);
}

/**
 * Renderiza el ícono SVG de marca HabitaPay en tamaño configurable.
 */
export function renderBrandLogo(size = 20) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M3 10.5L12 3L21 10.5V20C21 20.5523 20.5523 21 20 21H4C3.44772 21 3 20.5523 3 20V10.5Z" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>
      <path d="M9.5 14.5C9.5 13.3954 10.6193 12.5 12 12.5C13.3807 12.5 14.5 13.3954 14.5 14.5C14.5 15.6046 13.3807 16.5 12 16.5C10.6193 16.5 9.5 17.3954 9.5 18.5" stroke="#FFFFFF" stroke-width="1.75" stroke-linecap="round"></path>
      <path d="M12 11V19.5" stroke="#FFFFFF" stroke-width="1.75" stroke-linecap="round"></path>
    </svg>
  `;
}

/**
 * Copia texto al portapapeles con respaldo compatible para navegadores móviles.
 */
export async function copyTextToClipboard(text) {
  const content = String(text ?? '');
  if (navigator?.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(content);
      return true;
    } catch {
      // Continúa con el respaldo textarea si el permiso de portapapeles falla.
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = content;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!copied) {
    throw new Error('No se pudo copiar al portapapeles.');
  }
  return true;
}

/**
 * Descarga un archivo de texto plano UTF-8 desde el navegador.
 */
export function downloadTextFile(filename, content) {
  const blob = new Blob([String(content ?? '')], {
    type: 'text/plain;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
