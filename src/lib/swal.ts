'use client';

import Swal from 'sweetalert2';

function getThemeColors() {
  if (typeof document === 'undefined') return {};
  const isDark =
    document.documentElement.classList.contains('dark') ||
    document.documentElement.getAttribute('data-theme') === 'dark';
  return isDark
    ? { background: '#0f172a', color: '#f1f5f9' }
    : { background: '#ffffff', color: '#0f172a' };
}

function inferIcon(message: string): 'error' | 'success' | 'warning' | 'info' {
  const lower = message.toLowerCase();
  if (/error|fall[oó]|no se pudo|inv[aá]lid|conexi[oó]n/.test(lower)) return 'error';
  if (/¡|copiad|guardad|eliminad|actualizad|éxito|exito|completad/.test(lower)) return 'success';
  if (/debe|requerid|advertencia|atenci[oó]n|al menos/.test(lower)) return 'warning';
  return 'info';
}

export function showAlert(
  message: string,
  icon?: 'info' | 'success' | 'warning' | 'error',
  title?: string
) {
  const text = String(message ?? '');
  const resolvedIcon = icon || inferIcon(text);
  const resolvedTitle =
    title ||
    (resolvedIcon === 'error'
      ? 'Error'
      : resolvedIcon === 'success'
      ? 'Listo'
      : resolvedIcon === 'warning'
      ? 'Atención'
      : 'Información');

  return Swal.fire({
    icon: resolvedIcon,
    title: resolvedTitle,
    text,
    confirmButtonText: 'Aceptar',
    confirmButtonColor: resolvedIcon === 'error' ? '#dc2626' : '#2563eb',
    ...getThemeColors(),
  });
}

export async function showConfirm(
  message: string,
  title?: string,
  confirmText?: string
): Promise<boolean> {
  const text = String(message ?? '');
  const isDanger = /eliminar|limpiar|borrar|permanente|perder[aá]n/i.test(text);
  const res = await Swal.fire({
    icon: isDanger ? 'warning' : 'question',
    title: title || (isDanger ? 'Confirmar acción' : 'Confirmar'),
    text,
    showCancelButton: true,
    confirmButtonText: confirmText || (isDanger ? 'Sí, continuar' : 'Aceptar'),
    cancelButtonText: 'Cancelar',
    confirmButtonColor: isDanger ? '#dc2626' : '#2563eb',
    cancelButtonColor: '#64748b',
    reverseButtons: true,
    ...getThemeColors(),
  });
  return Boolean(res.isConfirmed);
}

export function showToast(
  message: string,
  icon?: 'info' | 'success' | 'warning' | 'error',
  durationMs: number = 3200
) {
  const text = String(message ?? '');
  const resolvedIcon = icon || inferIcon(text);
  const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: durationMs,
    timerProgressBar: true,
    didOpen: (toast) => {
      toast.onmouseenter = Swal.stopTimer;
      toast.onmouseleave = Swal.resumeTimer;
    },
    ...getThemeColors(),
  });

  return Toast.fire({
    icon: resolvedIcon,
    title: text,
  });
}
