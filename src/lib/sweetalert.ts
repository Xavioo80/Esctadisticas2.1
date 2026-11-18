import Swal, { SweetAlertOptions, SweetAlertResult } from 'sweetalert2';

// Custom dark/light aware styles for SweetAlert2
const isDarkMode = (): boolean => {
  if (typeof window === 'undefined') return false;
  return (
    document.documentElement.classList.contains('dark') ||
    document.body.classList.contains('dark') ||
    document.documentElement.getAttribute('data-theme') === 'dark'
  );
};

export const getSwalThemeConfig = () => {
  const dark = isDarkMode();
  return {
    background: dark ? '#0f172a' : '#ffffff',
    color: dark ? '#f8fafc' : '#0f172a',
    confirmButtonColor: '#3b82f6',
    cancelButtonColor: '#64748b',
    customClass: {
      popup: 'rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl backdrop-blur-md',
      title: 'font-bold text-base text-slate-900 dark:text-slate-100',
      htmlContainer: 'text-xs text-slate-600 dark:text-slate-300',
      confirmButton: 'px-4 py-2 text-xs font-bold rounded-lg shadow-sm',
      cancelButton: 'px-4 py-2 text-xs font-bold rounded-lg shadow-sm',
    },
  };
};

export const showAlert = (options: SweetAlertOptions): Promise<SweetAlertResult> => {
  const theme = getSwalThemeConfig();
  return Swal.fire({
    ...theme,
    ...options,
    customClass: {
      ...theme.customClass,
      ...options.customClass,
    },
  });
};

export const showSuccess = (title: string, text?: string) => {
  return showAlert({
    icon: 'success',
    title,
    text,
    timer: 2000,
    showConfirmButton: false,
  });
};

export const showError = (title: string, text?: string) => {
  return showAlert({
    icon: 'error',
    title,
    text,
    confirmButtonText: 'Entendido',
  });
};

export const showWarning = (title: string, text?: string) => {
  return showAlert({
    icon: 'warning',
    title,
    text,
    confirmButtonText: 'Aceptar',
  });
};

export const showConfirm = async (
  title: string,
  text: string,
  confirmButtonText = 'Sí, continuar',
  cancelButtonText = 'Cancelar'
): Promise<boolean> => {
  const result = await showAlert({
    icon: 'question',
    title,
    text,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    reverseButtons: true,
  });
  return result.isConfirmed;
};

export const showLoading = (title = 'Procesando...') => {
  const theme = getSwalThemeConfig();
  Swal.fire({
    ...theme,
    title,
    allowOutsideClick: false,
    allowEscapeKey: false,
    didOpen: () => {
      Swal.showLoading();
    },
  });
};

export const closeLoading = () => {
  Swal.close();
};

export default Swal;
