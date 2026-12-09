import { renderBrandLogo, escapeHtml } from '../components/dom.js';
import { renderFooter } from '../components/Footer.js';
import {
  loginUser,
  loginWithGoogle,
  registerUser,
} from '../services/authService.js';

export function renderAuthScreen(container) {
  let mode = 'login';
  let isSubmitting = false;

  container.innerHTML = `
    <div class="hp-mobile-shell flex flex-col justify-between px-page-margin py-gutter-lg">
      <main class="flex-1 flex flex-col justify-center gap-gutter-lg">
        <header class="flex flex-col items-center text-center gap-gutter-sm">
          <div class="w-14 h-14 rounded-lg bg-primary flex items-center justify-center shadow-sm">
            ${renderBrandLogo(30)}
          </div>
          <div class="flex flex-col items-center gap-gutter-xs">
            <h1 class="font-display text-display-lg-mobile text-on-surface tracking-tight">HabitaPay</h1>
            <p class="font-body text-body-md text-on-surface-muted text-pretty">
              Control mensual de habitaciones y cobros
            </p>
          </div>
        </header>

        <section class="bg-surface-card border border-outline-subtle rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-lg">
          <div class="w-full">
            <div role="tablist" aria-label="Modo de acceso" class="grid grid-cols-2 gap-1 p-1 bg-surface-tab-track rounded-md">
              <button
                role="tab"
                type="button"
                id="tab-login"
                aria-selected="true"
                class="py-2 px-3 rounded-sm bg-surface-card text-on-surface shadow-sm font-label text-label-md transition-colors cursor-pointer"
              >
                Iniciar sesión
              </button>
              <button
                role="tab"
                type="button"
                id="tab-register"
                aria-selected="false"
                class="py-2 px-3 rounded-sm text-on-surface-muted hover:text-on-surface font-label text-label-md transition-colors cursor-pointer"
              >
                Crear cuenta
              </button>
            </div>

            <div class="pt-gutter-lg">
              <form id="auth-form" class="flex flex-col gap-gutter-md" novalidate>
                <label class="flex flex-col gap-gutter-xs w-full">
                  <span class="font-label text-label-md text-on-surface">Correo electrónico</span>
                  <div class="relative flex items-center">
                    <span aria-hidden="true" class="material-symbols-outlined text-title-md text-on-surface-muted absolute left-3.5 pointer-events-none">mail</span>
                    <input
                      id="input-email"
                      type="email"
                      placeholder="nombre@correo.pe"
                      inputmode="email"
                      autocomplete="email"
                      required
                      class="w-full bg-surface-card text-on-surface placeholder:text-on-surface-muted/60 border border-outline rounded-md pl-10 pr-3.5 py-2.5 font-body text-body-md focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </label>

                <label class="flex flex-col gap-gutter-xs w-full">
                  <span class="font-label text-label-md text-on-surface">Contraseña</span>
                  <div class="relative flex items-center">
                    <span aria-hidden="true" class="material-symbols-outlined text-title-md text-on-surface-muted absolute left-3.5 pointer-events-none">lock</span>
                    <input
                      id="input-password"
                      type="password"
                      placeholder="Mínimo 6 caracteres"
                      autocomplete="current-password"
                      required
                      class="w-full bg-surface-card text-on-surface placeholder:text-on-surface-muted/60 border border-outline rounded-md pl-10 pr-11 py-2.5 font-body text-body-md focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                    <button
                      id="toggle-password"
                      type="button"
                      aria-label="Mostrar contraseña"
                      class="inline-flex items-center justify-center w-9 h-9 rounded-sm text-on-surface-muted hover:text-on-surface hover:bg-surface-tab-track cursor-pointer absolute right-1"
                    >
                      <span id="toggle-password-icon" class="material-symbols-outlined text-title-md" aria-hidden="true">visibility</span>
                    </button>
                  </div>
                </label>

                <div
                  id="auth-error-box"
                  role="alert"
                  class="hidden items-start gap-2.5 bg-error-container text-on-error-container border border-error/25 rounded-md px-3.5 py-2.5"
                >
                  <span class="material-symbols-outlined text-title-md text-error shrink-0 mt-0.5" aria-hidden="true">error</span>
                  <span id="auth-error-text" class="font-body text-body-sm text-on-error-container"></span>
                </div>

                <button
                  id="submit-btn"
                  type="submit"
                  class="w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary hover:bg-primary-hover rounded-md px-5 py-3 font-label text-label-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span id="submit-btn-label">Ingresar</span>
                </button>
              </form>

              <div class="relative flex items-center my-gutter-md" aria-hidden="true">
                <div class="flex-grow border-t border-outline-subtle"></div>
                <span class="px-3 font-label text-label-sm text-on-surface-muted">o</span>
                <div class="flex-grow border-t border-outline-subtle"></div>
              </div>

              <div class="flex flex-col gap-gutter-xs">
                <button
                  id="google-login-btn"
                  type="button"
                  class="w-full inline-flex items-center justify-center gap-2.5 bg-surface-card text-on-surface border border-outline hover:bg-surface-tab-track rounded-md px-5 py-3 font-label text-label-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.1A12 12 0 0 0 12 24z" />
                    <path fill="#FBBC05" d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.62H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.1z" />
                    <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.28 6.62l4 3.1c.95-2.85 3.6-4.97 6.72-4.97z" />
                  </svg>
                  <span id="google-btn-label">Continuar con Google</span>
                </button>
                <p class="font-body text-label-sm text-on-surface-muted text-center">
                  Acceso de administrador con cuenta Google
                </p>
              </div>
            </div>
          </div>
        </section>

        <div class="flex items-center justify-center gap-1.5 text-on-surface-muted">
          <span class="material-symbols-outlined text-body-md text-primary" aria-hidden="true">payments</span>
          <span class="font-label text-label-sm text-on-surface-muted">Cobros mensuales en Soles (S/) · Perú</span>
        </div>
      </main>

      ${renderFooter('pt-gutter-lg text-center')}
    </div>
  `;

  const tabLogin = container.querySelector('#tab-login');
  const tabRegister = container.querySelector('#tab-register');
  const form = container.querySelector('#auth-form');
  const emailInput = container.querySelector('#input-email');
  const passwordInput = container.querySelector('#input-password');
  const togglePasswordBtn = container.querySelector('#toggle-password');
  const togglePasswordIcon = container.querySelector('#toggle-password-icon');
  const errorBox = container.querySelector('#auth-error-box');
  const errorText = container.querySelector('#auth-error-text');
  const submitBtn = container.querySelector('#submit-btn');
  const submitLabel = container.querySelector('#submit-btn-label');
  const googleBtn = container.querySelector('#google-login-btn');
  const googleBtnLabel = container.querySelector('#google-btn-label');

  function showError(message) {
    errorText.innerHTML = escapeHtml(message);
    errorBox.classList.remove('hidden');
    errorBox.classList.add('flex');
  }

  function clearError() {
    errorBox.classList.add('hidden');
    errorBox.classList.remove('flex');
    errorText.textContent = '';
  }

  function updateMode(nextMode) {
    if (isSubmitting) return;
    mode = nextMode;
    clearError();
    const isLogin = mode === 'login';
    tabLogin.setAttribute('aria-selected', String(isLogin));
    tabRegister.setAttribute('aria-selected', String(!isLogin));

    if (isLogin) {
      tabLogin.classList.add('bg-surface-card', 'text-on-surface', 'shadow-sm');
      tabLogin.classList.remove('text-on-surface-muted');
      tabRegister.classList.remove('bg-surface-card', 'text-on-surface', 'shadow-sm');
      tabRegister.classList.add('text-on-surface-muted');
      passwordInput.setAttribute('autocomplete', 'current-password');
      submitLabel.textContent = 'Ingresar';
    } else {
      tabRegister.classList.add('bg-surface-card', 'text-on-surface', 'shadow-sm');
      tabRegister.classList.remove('text-on-surface-muted');
      tabLogin.classList.remove('bg-surface-card', 'text-on-surface', 'shadow-sm');
      tabLogin.classList.add('text-on-surface-muted');
      passwordInput.setAttribute('autocomplete', 'new-password');
      submitLabel.textContent = 'Crear cuenta';
    }
  }

  tabLogin.addEventListener('click', () => updateMode('login'));
  tabRegister.addEventListener('click', () => updateMode('register'));

  togglePasswordBtn.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePasswordIcon.textContent = isHidden ? 'visibility_off' : 'visibility';
    togglePasswordBtn.setAttribute(
      'aria-label',
      isHidden ? 'Ocultar contraseña' : 'Mostrar contraseña'
    );
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    clearError();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError('Ingresa un correo electrónico válido para continuar.');
      emailInput.focus();
      return;
    }

    if (password.length < 6) {
      showError('La contraseña debe tener al menos 6 caracteres.');
      passwordInput.focus();
      return;
    }

    isSubmitting = true;
    submitBtn.disabled = true;
    googleBtn.disabled = true;
    submitLabel.textContent =
      mode === 'login' ? 'Ingresando...' : 'Creando cuenta...';

    try {
      if (mode === 'login') {
        await loginUser(email, password);
      } else {
        await registerUser(email, password);
      }
    } catch (error) {
      showError(error.message || 'No se pudo completar la autenticación.');
      isSubmitting = false;
      submitBtn.disabled = false;
      googleBtn.disabled = false;
      submitLabel.textContent = mode === 'login' ? 'Ingresar' : 'Crear cuenta';
    }
  });

  googleBtn.addEventListener('click', async () => {
    if (isSubmitting) return;
    clearError();

    isSubmitting = true;
    submitBtn.disabled = true;
    googleBtn.disabled = true;
    googleBtnLabel.textContent = 'Conectando con Google...';

    try {
      await loginWithGoogle();
    } catch (error) {
      showError(error.message || 'No se pudo iniciar sesión con Google.');
      isSubmitting = false;
      submitBtn.disabled = false;
      googleBtn.disabled = false;
      googleBtnLabel.textContent = 'Continuar con Google';
    }
  });
}
