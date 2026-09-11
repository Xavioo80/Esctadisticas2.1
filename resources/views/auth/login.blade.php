<!DOCTYPE html>
<html lang="es" data-theme="{{ request()->cookie('sing_theme', 'light') }}">

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>CIS San Miguel — Portal de Acceso</title>
  <meta name="description"
    content="Portal de inicio de sesión institucional para el Centro Integral de Salud San Miguel.">

  <!-- Favicon -->
  <link rel="icon" type="image/x-icon" href="{{ asset('img/favicon.ico') }}">
  <link rel="icon" type="image/png" sizes="32x32" href="{{ asset('img/favicon-32x32.png') }}">
  <link rel="icon" type="image/png" sizes="16x16" href="{{ asset('img/favicon-16x16.png') }}">
  <link rel="apple-touch-icon" sizes="180x180" href="{{ asset('img/apple-touch-icon.png') }}">
  <link rel="shortcut icon" href="{{ asset('img/favicon.ico') }}">

  <!-- Google Fonts: Plus Jakarta Sans & Inter -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link
    href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&display=swap"
    rel="stylesheet">

  <!-- Bootstrap Icons -->
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">

  <!-- Theme Stylesheets -->
  <link rel="stylesheet" href="{{ asset('assets/css/sing-theme.css') }}">

  <!-- Inline Synchronous Theme Init -->
  <script>
    (function () {
      try {
        var theme = localStorage.getItem('sing_theme');
        if (theme === 'light' || theme === 'dark') {
          document.documentElement.setAttribute('data-theme', theme);
        }
      } catch (e) { }
    })();
  </script>

  <style>
    *,
    *::before,
    *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    :root {
      --cis-navy: #0C3B78;
      --cis-navy-dark: #072349;
      --cis-green: #3E9B32;
      --cis-green-dark: #2E7D32;
      --cis-gold: #D4AF37;
      --cis-gold-dark: #B38023;
      --cis-bg-left: #f8fafc;
      --cis-card-bg: #ffffff;
      --cis-text-dark: #0f172a;
      --cis-text-muted: #64748b;
      --cis-border: #e2e8f0;
      --cis-input-bg: #f8fafc;
    }

    [data-theme="dark"] {
      --cis-bg-left: #0b132b;
      --cis-card-bg: #111c44;
      --cis-text-dark: #f8fafc;
      --cis-text-muted: #94a3b8;
      --cis-border: rgba(255, 255, 255, 0.12);
      --cis-input-bg: rgba(15, 23, 42, 0.6);
    }

    body {
      font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
      background-color: var(--cis-bg-left);
      color: var(--cis-text-dark);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      overflow-x: hidden;
      margin: 0;
      line-height: 1.5;
    }

    /* Contenedor Split Screen */
    .cis-split-layout {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
      width: 100%;
    }

    @media (min-width: 1024px) {
      .cis-split-layout {
        flex-direction: row;
        height: 100vh;
        max-height: 100vh;
        overflow: hidden;
      }
    }

    /* Columna Izquierda: Formulario */
    .cis-panel-left {
      width: 100%;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      padding: 1.5rem 1rem;
      position: relative;
      background-color: var(--cis-bg-left);
      overflow-y: auto;
    }

    @media (min-width: 1024px) {
      .cis-panel-left {
        width: 46%;
        max-width: 550px;
        height: 100vh;
        max-height: 100vh;
        padding: 1rem 1.75rem;
        overflow: hidden;
      }
    }

    /* Marca de agua en la esquina */
    .cis-watermark {
      position: absolute;
      bottom: -3.5rem;
      left: -3.5rem;
      width: 18rem;
      height: 18rem;
      opacity: 0.05;
      pointer-events: none;
      z-index: 0;
      border-radius: 50%;
      overflow: hidden;
    }

    [data-theme="dark"] .cis-watermark {
      opacity: 0.07;
    }

    /* Botón flotante de tema */
    .cis-theme-toggle {
      position: absolute;
      top: 0.85rem;
      left: 0.85rem;
      z-index: 30;
    }

    .cis-btn-theme {
      background: var(--cis-card-bg);
      border: 1px solid var(--cis-border);
      color: var(--cis-text-muted);
      border-radius: 9999px;
      padding: 0.3rem 0.75rem;
      font-size: 0.74rem;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
      transition: all 0.2s ease;
    }

    .cis-btn-theme:hover {
      color: var(--cis-navy);
      border-color: var(--cis-navy);
      transform: translateY(-1px);
    }

    [data-theme="dark"] .cis-btn-theme:hover {
      color: #60a5fa;
      border-color: #60a5fa;
    }

    /* Contenedor del Formulario */
    .cis-form-box {
      width: 100%;
      max-width: 395px;
      position: relative;
      z-index: 1;
      margin: auto 0;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    /* Cabecera Institucional */
    .cis-brand-header {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      margin-bottom: 0.75rem;
    }

    .cis-logo-frame {
      width: 78px;
      height: 78px;
      margin-bottom: 0.35rem;
      transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease;
      cursor: pointer;
      border-radius: 50%;
      overflow: hidden;
      box-shadow: 0 4px 16px rgba(12, 59, 120, 0.16);
      border: 2px solid rgba(12, 59, 120, 0.18);
      background: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    [data-theme="dark"] .cis-logo-frame {
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.55);
      border-color: rgba(96, 165, 250, 0.3);
      background: #1b2530;
    }

    .cis-logo-frame:hover {
      transform: scale(1.06);
    }

    /* Contenedor e imágenes de Logo Institucional Dual (Claro / Oscuro) */
    .cis-emblem-container {
      width: 100%;
      height: 100%;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      overflow: hidden;
    }

    .cis-logo-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 50%;
      display: block;
      user-select: none;
      -webkit-user-drag: none;
      transition: opacity 0.25s ease, transform 0.25s ease;
    }

    /* Reglas de visualización por tema */
    .cis-logo-dark {
      display: none !important;
    }

    .cis-logo-light {
      display: block !important;
    }

    [data-theme="dark"] .cis-logo-dark {
      display: block !important;
    }

    [data-theme="dark"] .cis-logo-light {
      display: none !important;
    }

    /* El pill del slider derecho siempre se mantiene en modo oscuro */
    .cis-pill-facility .cis-logo-dark {
      display: block !important;
    }

    .cis-pill-facility .cis-logo-light {
      display: none !important;
    }

    .cis-main-title {
      font-size: 1.08rem;
      font-weight: 800;
      color: var(--cis-navy);
      letter-spacing: -0.01em;
      line-height: 1.15;
      margin-bottom: 0.12rem;
      text-transform: uppercase;
    }

    [data-theme="dark"] .cis-main-title {
      color: #93c5fd;
    }

    .cis-badge-title {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      margin-top: 0.08rem;
    }

    .cis-badge-line {
      height: 2px;
      width: 1.25rem;
      background-color: var(--cis-green);
      border-radius: 9999px;
    }

    .cis-badge-text {
      font-size: 0.68rem;
      font-weight: 800;
      letter-spacing: 0.12em;
      color: var(--cis-green);
      text-transform: uppercase;
    }

    .cis-slogan {
      font-size: 0.62rem;
      font-weight: 700;
      color: var(--cis-gold);
      letter-spacing: 0.08em;
      margin-top: 0.18rem;
      text-transform: uppercase;
    }

    /* Tarjeta de Login */
    .cis-card {
      background-color: var(--cis-card-bg);
      border-radius: 1.15rem;
      box-shadow: 0 10px 28px -4px rgba(0, 0, 0, 0.08), 0 0 0 1px var(--cis-border);
      padding: 1.2rem 1.4rem;
      position: relative;
      overflow: hidden;
    }

    /* Línea superior tricolor */
    .cis-card-accent {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 5px;
      background: linear-gradient(90deg, var(--cis-navy) 0%, var(--cis-green) 50%, var(--cis-gold) 100%);
    }

    /* Tab única: Iniciar Sesión */
    .cis-tab-header {
      display: flex;
      background: var(--cis-input-bg);
      border-radius: 0.65rem;
      padding: 0.2rem;
      margin-bottom: 0.7rem;
      border: 1px solid var(--cis-border);
    }

    .cis-tab-item {
      flex: 1;
      padding: 0.4rem 0.65rem;
      text-align: center;
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--cis-navy);
      background: var(--cis-card-bg);
      border-radius: 0.5rem;
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.04);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.45rem;
    }

    [data-theme="dark"] .cis-tab-item {
      color: #93c5fd;
    }

    /* Tipo de Perfil (4 Opciones: Estadísticas, UTA, ESFAM, Clubdm) */
    .cis-profile-select-label {
      display: block;
      font-size: 0.65rem;
      font-weight: 800;
      color: var(--cis-text-muted);
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-bottom: 0.35rem;
    }

    .cis-profile-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.3rem;
      background: var(--cis-input-bg);
      padding: 0.22rem;
      border-radius: 0.65rem;
      border: 1px solid var(--cis-border);
      margin-bottom: 0.75rem;
    }

    .cis-profile-btn {
      background: transparent;
      border: none;
      padding: 0.42rem 0.2rem;
      border-radius: 0.45rem;
      font-size: 0.68rem;
      font-weight: 700;
      color: var(--cis-text-muted);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.2rem;
      transition: all 0.2s ease;
      user-select: none;
    }

    .cis-profile-btn i,
    .cis-profile-btn svg {
      font-size: 0.85rem;
      width: 16px;
      height: 16px;
      flex-shrink: 0;
    }

    .cis-profile-btn:hover {
      background: rgba(12, 59, 120, 0.08);
      color: var(--cis-navy);
    }

    /* Estado Activo para cada Perfil */
    .cis-profile-btn.active[data-profile="estadisticas"] {
      background-color: var(--cis-navy) !important;
      color: #ffffff !important;
      box-shadow: 0 2px 8px rgba(12, 59, 120, 0.35);
    }

    .cis-profile-btn.active[data-profile="uta"] {
      background-color: var(--cis-green) !important;
      color: #ffffff !important;
      box-shadow: 0 2px 8px rgba(62, 155, 50, 0.35);
    }

    .cis-profile-btn.active[data-profile="esfam"] {
      background-color: #4338ca !important;
      color: #ffffff !important;
      box-shadow: 0 2px 8px rgba(67, 56, 202, 0.35);
    }

    .cis-profile-btn.active[data-profile="clubdm"] {
      background-color: #b45309 !important;
      color: #ffffff !important;
      box-shadow: 0 2px 8px rgba(180, 83, 9, 0.35);
    }

    /* Inputs y Campos */
    .cis-form-group {
      margin-bottom: 0.65rem;
    }

    .cis-label {
      display: block;
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--cis-text-dark);
      margin-bottom: 0.22rem;
    }

    .cis-input-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }

    .cis-input-icon {
      position: absolute;
      left: 0.8rem;
      color: var(--cis-text-muted);
      font-size: 0.90rem;
      pointer-events: none;
      transition: color 0.2s ease;
    }

    .cis-input {
      width: 100%;
      padding: 0.52rem 2.3rem 0.52rem 2.2rem;
      font-size: 0.82rem;
      font-family: inherit;
      background-color: var(--cis-input-bg);
      border: 1px solid var(--cis-border);
      border-radius: 0.6rem;
      color: var(--cis-text-dark);
      transition: all 0.2s ease;
    }

    .cis-input:focus {
      outline: none;
      background-color: var(--cis-card-bg);
      border-color: var(--cis-navy);
      box-shadow: 0 0 0 3px rgba(12, 59, 120, 0.12);
    }

    .cis-input:focus~.cis-input-icon {
      color: var(--cis-navy);
    }

    .cis-btn-toggle-pwd {
      position: absolute;
      right: 0.6rem;
      background: none;
      border: none;
      color: var(--cis-text-muted);
      font-size: 0.95rem;
      cursor: pointer;
      padding: 0.2rem 0.35rem;
    }

    .cis-btn-toggle-pwd:hover {
      color: var(--cis-text-dark);
    }

    .cis-forgot-link {
      font-size: 0.70rem;
      color: var(--cis-navy);
      text-decoration: none;
      font-weight: 600;
      transition: all 0.2s ease;
    }

    .cis-forgot-link:hover {
      color: var(--cis-green);
      text-decoration: underline;
    }

    [data-theme="dark"] .cis-forgot-link {
      color: #93c5fd;
    }

    [data-theme="dark"] .cis-forgot-link:hover {
      color: #86efac;
    }

    /* Opciones: Recordar & Demo */
    .cis-options-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.72rem;
      margin-bottom: 0.75rem;
    }

    .cis-checkbox-label {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      color: var(--cis-text-muted);
      cursor: pointer;
      user-select: none;
    }

    .cis-checkbox-label input[type="checkbox"] {
      accent-color: var(--cis-navy);
      width: 14px;
      height: 14px;
      cursor: pointer;
    }

    .cis-btn-autofill {
      background: none;
      border: none;
      color: var(--cis-green);
      font-weight: 700;
      font-size: 0.72rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      transition: opacity 0.2s;
    }

    .cis-btn-autofill:hover {
      opacity: 0.8;
      text-decoration: underline;
    }

    /* Botón Submit Institucional */
    .cis-btn-submit {
      width: 100%;
      padding: 0.65rem 1rem;
      font-size: 0.86rem;
      font-weight: 800;
      letter-spacing: 0.02em;
      background: linear-gradient(135deg, var(--cis-navy) 0%, var(--cis-green) 100%);
      color: #ffffff;
      border: none;
      border-radius: 0.65rem;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      box-shadow: 0 4px 14px rgba(12, 59, 120, 0.28);
      transition: all 0.2s ease;
    }

    .cis-btn-submit:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 6px 18px rgba(12, 59, 120, 0.38);
      filter: brightness(1.05);
    }

    .cis-btn-submit:disabled {
      opacity: 0.75;
      cursor: not-allowed;
    }

    /* Alerta de Error */
    .cis-alert-error {
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.3);
      color: #ef4444;
      padding: 0.5rem 0.75rem;
      border-radius: 0.55rem;
      font-size: 0.76rem;
      margin-bottom: 0.75rem;
      display: none;
      align-items: center;
      gap: 0.5rem;
    }

    /* Pie de la tarjeta */
    .cis-security-badge {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      margin-top: 0.65rem;
      font-size: 0.68rem;
      color: var(--cis-green);
      font-weight: 600;
    }

    /* Enlaces de soporte */
    .cis-support-links {
      text-align: center;
      margin-top: 0.65rem;
      font-size: 0.68rem;
      color: var(--cis-text-muted);
      line-height: 1.45;
    }

    .cis-support-links a {
      color: var(--cis-navy);
      text-decoration: none;
      font-weight: 600;
    }

    [data-theme="dark"] .cis-support-links a {
      color: #93c5fd;
    }

    .cis-support-links a:hover {
      text-decoration: underline;
    }

    .cis-footer-text {
      text-align: center;
      margin-top: 0.45rem;
      padding-top: 0.25rem;
      font-size: 0.65rem;
      color: var(--cis-text-muted);
    }

    /* Media queries para pantallas de menor altura vertical (laptops, 900px, 768px) */
    @media (max-height: 920px) and (min-width: 1024px) {
      .cis-panel-left {
        padding: 0.75rem 1.25rem;
      }

      .cis-logo-frame {
        width: 68px;
        height: 68px;
        margin-bottom: 0.2rem;
      }

      .cis-main-title {
        font-size: 1rem;
      }

      .cis-brand-header {
        margin-bottom: 0.55rem;
      }

      .cis-card {
        padding: 1rem 1.25rem;
      }

      .cis-tab-header,
      .cis-profile-grid {
        margin-bottom: 0.55rem;
      }

      .cis-profile-btn {
        padding: 0.35rem 0.15rem;
        font-size: 0.66rem;
      }

      .cis-form-group {
        margin-bottom: 0.5rem;
      }

      .cis-options-row {
        margin-bottom: 0.55rem;
      }

      .cis-btn-submit {
        padding: 0.58rem 1rem;
        font-size: 0.82rem;
      }

      .cis-security-badge {
        margin-top: 0.5rem;
      }

      .cis-support-links {
        margin-top: 0.5rem;
      }

      .cis-footer-text {
        margin-top: 0.3rem;
        padding-top: 0.15rem;
      }
    }

    /* =========================================================================
       COLUMNA DERECHA: CARRUSEL DE IMÁGENES CLÍNICAS (3s Auto-transition)
       ========================================================================= */
    .cis-panel-right {
      width: 100%;
      min-height: 480px;
      position: relative;
      overflow: hidden;
      background-color: #020617;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    @media (min-width: 1024px) {
      .cis-panel-right {
        width: 52%;
        min-height: 100vh;
      }
    }

    /* Slides de Fondo */
    .cis-slider-wrap {
      position: absolute;
      inset: 0;
      z-index: 0;
    }

    .cis-slide {
      position: absolute;
      inset: -15px;
      background-size: cover;
      background-position: center;
      opacity: 0;
      filter: brightness(0.40) contrast(1.08) saturate(0.8);
      transform: scale(1.02);
      transition: opacity 0.8s ease-in-out, transform 4s ease-out;
      pointer-events: none;
    }

    .cis-slide.active {
      opacity: 1;
      transform: scale(1);
      pointer-events: auto;
    }

    /* Gradiente superpuesto elegante y oscuro para máxima legibilidad sin saturación */
    .cis-slider-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(7, 26, 53, 0.84) 0%, rgba(11, 47, 92, 0.74) 45%, rgba(6, 24, 48, 0.96) 100%);
      backdrop-filter: blur(2px);
      z-index: 1;
    }

    /* Header del Carrusel */
    .cis-slider-header {
      position: relative;
      z-index: 10;
      padding: 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .cis-pill-facility {
      background: rgba(2, 6, 23, 0.65);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 9999px;
      padding: 0.4rem 0.9rem;
      color: #ffffff;
      font-size: 0.75rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      letter-spacing: 0.04em;
    }

    .cis-pill-facility span.dot {
      width: 6px;
      height: 6px;
      background-color: var(--cis-green);
      border-radius: 50%;
      box-shadow: 0 0 6px var(--cis-green);
    }

    /* Control de Carrusel en Header */
    .cis-carousel-ctrl {
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }

    .cis-pill-timer {
      background: rgba(255, 255, 255, 0.9);
      color: var(--cis-navy);
      border-radius: 9999px;
      padding: 0.35rem 0.8rem;
      font-size: 0.72rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    }

    .cis-btn-slider-action {
      background: rgba(2, 6, 23, 0.65);
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: #ffffff;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      transition: all 0.2s ease;
    }

    .cis-btn-slider-action:hover {
      background: var(--cis-navy);
      transform: scale(1.08);
    }

    /* Contenido Inferior del Slide */
    .cis-slider-footer {
      position: relative;
      z-index: 10;
      padding: 2rem 2rem 2.5rem;
      max-width: 680px;
    }

    .cis-slide-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      background: rgba(62, 155, 50, 0.25);
      border: 1px solid rgba(62, 155, 50, 0.5);
      color: #86efac;
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      padding: 0.25rem 0.75rem;
      border-radius: 9999px;
      margin-bottom: 0.85rem;
      backdrop-filter: blur(6px);
    }

    .cis-slide-tagline {
      font-size: 0.75rem;
      font-weight: 700;
      color: #fbbf24;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      display: flex;
      align-items: center;
      gap: 0.4rem;
      margin-bottom: 0.4rem;
    }

    .cis-slide-title {
      font-size: 1.8rem;
      font-weight: 800;
      color: #ffffff;
      line-height: 1.2;
      margin-bottom: 0.6rem;
      text-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
    }

    @media (min-width: 1024px) {
      .cis-slide-title {
        font-size: 2.1rem;
      }
    }

    .cis-slide-desc {
      font-size: 0.88rem;
      color: rgba(255, 255, 255, 0.85);
      line-height: 1.5;
      margin-bottom: 1.25rem;
      max-width: 520px;
    }

    /* Tag de estadísticas en el slide */
    .cis-slide-stat {
      display: inline-flex;
      align-items: center;
      gap: 0.65rem;
      background: rgba(15, 23, 42, 0.75);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 0.75rem;
      padding: 0.45rem 0.9rem;
    }

    .cis-stat-val {
      font-size: 0.95rem;
      font-weight: 800;
      color: #34d399;
      border-right: 1px solid rgba(255, 255, 255, 0.2);
      padding-right: 0.65rem;
    }

    .cis-stat-label {
      font-size: 0.72rem;
      color: rgba(255, 255, 255, 0.8);
      font-weight: 500;
    }

    /* Paginador & Barra de Progreso */
    .cis-slider-bottom-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 1.5rem;
      padding-top: 1rem;
      border-top: 1px solid rgba(255, 255, 255, 0.12);
    }

    .cis-dots-group {
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }

    .cis-dot {
      width: 8px;
      height: 8px;
      border-radius: 9999px;
      background: rgba(255, 255, 255, 0.3);
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .cis-dot.active {
      width: 24px;
      background: var(--cis-green);
    }

    .cis-progress-container {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      height: 4px;
      background: rgba(255, 255, 255, 0.15);
      z-index: 20;
    }

    .cis-progress-bar {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, var(--cis-green), var(--cis-gold));
      transition: width 0.05s linear;
    }

    /* =========================================================================
       CAPA OVERLAY DE VIDEO DE ENTRADA (CINEMATOGRÁFICO)
       ========================================================================= */
    #loginVideoOverlay {
      position: fixed;
      inset: 0;
      z-index: 999999;
      background-color: #000000;
      display: none;
      align-items: center;
      justify-content: center;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1);
    }

    #loginVideoOverlay.active {
      display: flex;
      opacity: 1;
      pointer-events: auto;
    }

    #introVideo {
      width: 100vw;
      height: 100vh;
      object-fit: cover;
      display: block;
    }

    .btn-skip-video {
      position: absolute;
      top: 1.5rem;
      right: 1.5rem;
      z-index: 1000000;
      background: rgba(15, 23, 42, 0.8);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.25);
      color: #ffffff;
      padding: 0.55rem 1.15rem;
      border-radius: 9999px;
      font-size: 0.84rem;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.5);
      transition: all 0.2s ease;
    }

    .btn-skip-video:hover {
      background: var(--cis-navy);
      transform: scale(1.04);
    }

    .login-welcome-banner {
      position: absolute;
      bottom: 2rem;
      left: 50%;
      transform: translateX(-50%);
      z-index: 1000000;
      background: rgba(0, 0, 0, 0.65);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 9999px;
      padding: 0.45rem 1.15rem;
      color: #ffffff;
      font-size: 0.82rem;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
  </style>
</head>

<body>

  <!-- Layout Principal Split-Screen -->
  <div class="cis-split-layout" id="cisMainLayout">

    <!-- =====================================================================
         COLUMNA IZQUIERDA: FORMULARIO CORPORATIVO CIS SAN MIGUEL
         ===================================================================== -->
    <div class="cis-panel-left">

      <!-- Marca de Agua de Fondo -->
      <div class="cis-watermark">
        @include('auth.partials.cis-logo', ['showText' => false])
      </div>

      <!-- Selector de Modo Oscuro / Claro -->
      <div class="cis-theme-toggle">
        <button type="button" class="cis-btn-theme" id="btnToggleTheme" title="Alternar Modo Oscuro / Claro">
          <i class="bi bi-moon-stars" id="themeIcon"></i>
          <span id="themeLabel">Modo Oscuro</span>
        </button>
      </div>

      <!-- Cuadro Central del Formulario -->
      <div class="cis-form-box">

        <!-- Cabecera Institucional Oficial -->
        <div class="cis-brand-header">
          <div class="cis-logo-frame">
            @include('auth.partials.cis-logo', ['showText' => true])
          </div>
          <h1 class="cis-main-title">Centro Integral de Salud</h1>
          <div class="cis-badge-title">
            <span class="cis-badge-line"></span>
            <span class="cis-badge-text">CIS San Miguel</span>
            <span class="cis-badge-line"></span>
          </div>
          <p class="cis-slogan">Salud • Compromiso • Bienestar</p>
        </div>

        <!-- Tarjeta de Login -->
        <div class="cis-card">
          <!-- Borde Tricolor -->
          <div class="cis-card-accent"></div>

          <!-- Selector de Tipo de Perfil (Estadísticas, UTA, ESFAM, Clubdm) -->
          <label class="cis-profile-select-label">Tipo de Perfil</label>
          <div class="cis-profile-grid" id="profileGrid">
            <button type="button" class="cis-profile-btn active" data-profile="estadisticas"
              title="Estadísticas y Epidemiología">
              <i class="bi bi-bar-chart-fill"></i>
              <span>Estadísticas</span>
            </button>
            <button type="button" class="cis-profile-btn" data-profile="uta"
              title="UTA (Unidad de Tuberculosis / Vigilancia y Control de Vectores)">
              <svg class="cis-zancudo-svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
                stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block;">
                <!-- Aguijón / Probóscide fino -->
                <line x1="12" y1="1" x2="12" y2="4.5" stroke-width="1.8" />
                <!-- Cabeza -->
                <circle cx="12" cy="5.8" r="1.3" fill="currentColor" />
                <!-- Antenas curvas -->
                <path d="M10.8 4.8 C9 3, 7.5 3.2, 6 4" />
                <path d="M13.2 4.8 C15 3, 16.5 3.2, 18 4" />
                <!-- Tórax -->
                <ellipse cx="12" cy="9" rx="1.6" ry="1.9" fill="currentColor" />
                <!-- Abdomen alargado de zancudo con anillos -->
                <path d="M12 11 C11.2 13.5, 11 16.8, 12 21 C12.8 17, 12.8 13.5, 12 11 Z" fill="currentColor" />
                <!-- Rayas transversales características de Aedes -->
                <line x1="11.2" y1="13.5" x2="12.8" y2="13.5" stroke="var(--cis-card-bg)" stroke-width="0.7" />
                <line x1="11.4" y1="16" x2="12.6" y2="16" stroke="var(--cis-card-bg)" stroke-width="0.7" />
                <line x1="11.5" y1="18.5" x2="12.5" y2="18.5" stroke="var(--cis-card-bg)" stroke-width="0.7" />
                <!-- Alas traslúcidas abiertas hacia los lados -->
                <path d="M12 8 C9.5 4.5, 4.5 5, 3.5 9.5 C5.5 10.2, 9.5 9.5, 12 8.5" fill="currentColor"
                  fill-opacity="0.25" />
                <path d="M12 8 C14.5 4.5, 19.5 5, 20.5 9.5 C18.5 10.2, 14.5 9.5, 12 8.5" fill="currentColor"
                  fill-opacity="0.25" />
                <!-- Patas articuladas largas (6 patas de zancudo) -->
                <!-- Patas delanteras -->
                <path d="M10.5 7.8 L6 5.8 L3 7.5" />
                <path d="M13.5 7.8 L18 5.8 L21 7.5" />
                <!-- Patas medias -->
                <path d="M10.5 9.2 L5.5 10.2 L2 13" />
                <path d="M13.5 9.2 L18.5 10.2 L22 13" />
                <!-- Patas traseras largas -->
                <path d="M11 11 L6 15.5 L4 21.5" />
                <path d="M13 11 L18 15.5 L20 21.5" />
              </svg>
              <span>UTA</span>
            </button>
            <button type="button" class="cis-profile-btn" data-profile="esfam" title="Estrategia de Salud Familiar">
              <i class="bi bi-people-fill"></i>
              <span>ESFAM</span>
            </button>
            <button type="button" class="cis-profile-btn" data-profile="clubdm" title="Club de Diabetes y Crónicos">
              <i class="bi bi-heart-pulse-fill"></i>
              <span>Clubdm</span>
            </button>
          </div>

          <!-- Mensaje Informativo si se selecciona otro perfil -->
          <div id="profileNotice"
            style="display: none; font-size: 0.72rem; padding: 0.4rem 0.65rem; border-radius: 0.5rem; background: rgba(62, 155, 50, 0.12); color: var(--cis-green-dark); margin-bottom: 0.85rem; border: 1px solid rgba(62, 155, 50, 0.25);">
            <i class="bi bi-info-circle-fill mr-1"></i> <span id="profileNoticeText"></span>
          </div>

          <!-- Alerta de Error -->
          <div class="cis-alert-error" id="loginAlert">
            <i class="bi bi-exclamation-triangle-fill" style="flex-shrink: 0;"></i>
            <span id="loginAlertText">Credenciales inválidas.</span>
          </div>

          <!-- Formulario de Acceso -->
          <form id="formLogin" action="{{ route('login') }}" method="POST">
            @csrf
            <!-- Entorno seleccionado -->
            <input type="hidden" name="entorno" id="inputEntorno" value="{{ old('entorno', 'estadisticas') }}">

            <!-- Campo Usuario / Correo -->
            <div class="cis-form-group">
              <label class="cis-label" for="inputEmail" id="labelUserField">Correo Institucional CIS</label>
              <div class="cis-input-wrapper">
                <input type="text" name="email" id="inputEmail" class="cis-input" placeholder="admin@admin.com"
                  value="{{ old('email', 'admin@admin.com') }}" required autofocus autocomplete="username">
                <i class="bi bi-envelope-fill cis-input-icon"></i>
              </div>
            </div>

            <!-- Campo Contraseña -->
            <div class="cis-form-group">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
                <label class="cis-label" for="inputPassword" style="margin-bottom: 0;">Contraseña</label>
                <a href="#" class="cis-forgot-link"
                  onclick="alert('Por favor contacte a Soporte CIS para restablecer sus credenciales.'); return false;">¿Olvidaste
                  tu contraseña?</a>
              </div>
              <div class="cis-input-wrapper">
                <input type="password" name="password" id="inputPassword" class="cis-input" placeholder="••••••••"
                  value="password" required autocomplete="current-password">
                <i class="bi bi-lock-fill cis-input-icon"></i>
                <button type="button" class="cis-btn-toggle-pwd" id="btnTogglePassword"
                  title="Mostrar u ocultar contraseña">
                  <i class="bi bi-eye" id="iconEye"></i>
                </button>
              </div>
            </div>

            <!-- Opciones: Recordar & Autocompletar -->
            <div class="cis-options-row">
              <label class="cis-checkbox-label">
                <input type="checkbox" name="remember" id="checkRemember" value="1" checked>
                <span>Recordar mis datos</span>
              </label>
              <button type="button" class="cis-btn-autofill" id="btnAutofillAdmin"
                title="Autocompletar credenciales de demostración">
                <i class="bi bi-magic"></i> Autocompletar Demo
              </button>
            </div>

            <!-- Botón Submit -->
            <button type="submit" class="cis-btn-submit" id="btnLoginSubmit">
              <span id="btnSubmitText">Iniciar Sesión</span>
              <i class="bi bi-arrow-right" id="btnSubmitIcon"></i>
            </button>
          </form>

          <!-- Pie de Seguridad -->
          <div class="cis-security-badge">
            <i class="bi bi-shield-check"></i>
            <span>Acceso seguro con cifrado médico institucional</span>
          </div>
        </div>



        <!-- Copyright -->
        <div class="cis-footer-text">
          &copy; {{ date('Y') }} Centro Integral de Salud San Miguel • Todos los derechos reservados.
        </div>
      </div>
    </div>

    <!-- =====================================================================
         COLUMNA DERECHA: SLIDER DE IMÁGENES CLÍNICAS CIS (3 Segundos)
         ===================================================================== -->
    <div class="cis-panel-right" id="cisPanelRight">

      <!-- Contenedor de Slides (Vista de Estadísticas / Análisis de Datos) -->
      <div class="cis-slider-wrap">
        <!-- Slide Único: Estadísticas y Análisis de Datos -->
        <div class="cis-slide active"
          style="background-image: url('https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1600&q=80');"
          data-index="0"></div>
      </div>

      <!-- Gradiente Superpuesto Tecnológico Institucional -->
      <div class="cis-slider-overlay"></div>

      <!-- Header Superior del Carrusel -->
      <div class="cis-slider-header">
        <div class="cis-pill-facility">
          <div style="width: 22px; height: 22px; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; overflow: hidden; flex-shrink: 0;">
            @include('auth.partials.cis-logo', ['showText' => false])
          </div>
          <span>CIS SAN MIGUEL</span>
          <span class="dot"></span>
        </div>

        <div class="cis-carousel-ctrl">
          <div class="cis-pill-timer" id="timerStatusPill">
            <i class="bi bi-bar-chart-fill text-success"></i>
            <span>Estadísticas 1.7</span>
          </div>
        </div>
      </div>

      <!-- Contenido Inferior Dinámico del Slide -->
      <div class="cis-slider-footer">
        <div class="cis-slide-badge" id="slideBadge">
          <i class="bi bi-shield-check"></i> <span id="slideBadgeText">Estadisticas CIS San Miguel</span>
        </div>

        <div class="cis-slide-tagline" id="slideTagline">
          <i class="bi bi-graph-up-arrow"></i> <span id="slideTaglineText">Sistema de analisis de datos</span>
        </div>

        <h2 class="cis-slide-title" id="slideTitle">
          Sistema de Analisis de Datos y Tecnologias
        </h2>

        <p class="cis-slide-desc" id="slideDesc">
          Gestiona tus horas médicas, recetas electrónicas y resultados de laboratorio de forma ágil, segura y
          confidencial.
        </p>

        <div style="display: flex; align-items: center; gap: 0.85rem; flex-wrap: wrap; margin-bottom: 0.5rem;">
          <div class="cis-slide-stat">
            <span class="cis-stat-val" id="slideStatVal">Instantáneo</span>
            <span class="cis-stat-label" id="slideStatLabel">Acceso a exámenes</span>
          </div>
          <span id="slideExtraLabel" style="color: rgba(255, 255, 255, 0.75); font-size: 0.74rem; font-weight: 500;">
            Atención oportuna • San Miguel
          </span>
        </div>
      </div>

    </div>
  </div>

  <!-- =========================================================================
       CAPA OVERLAY PARA REPRODUCCIÓN CINEMATOGRÁFICA DEL VIDEO ENTRADA LOGO
       ========================================================================= -->
  <div id="loginVideoOverlay">
    <video id="introVideo" preload="auto" playsinline>
      <source src="{{ asset('img/Videos/Entrada logo.mp4') }}" type="video/mp4">
      Tu navegador no soporta reproducción de video en HTML5.
    </video>

    <!-- Botón Omitir / Entrar -->
    <button type="button" class="btn-skip-video" id="btnSkipVideo">
      <span>Entrar al Sistema</span>
      <i class="bi bi-arrow-right-short" style="font-size: 1.3rem;"></i>
    </button>

    <!-- Píldora de Bienvenida -->
    <div class="login-welcome-banner">
      <i class="bi bi-check-circle-fill text-success mr-1"></i>
      <span id="welcomeUserName">Bienvenido al Sistema CIS San Miguel</span>
    </div>
  </div>

  <!-- Scripts -->
  <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
  <script src="{{ asset('assets/js/sing-animated-favicon.js') }}?v={{ @filemtime(public_path('assets/js/sing-animated-favicon.js')) }}"></script>
  <script src="{{ asset('assets/js/sing-theme.js') }}"></script>

  <script>
    $(document).ready(function () {

      // -----------------------------------------------------------------
      // 1. GESTIÓN DEL TEMA (MODO OSCURO / CLARO)
      // -----------------------------------------------------------------
      function syncThemeButton() {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const isDark = currentTheme === 'dark';
        $('#themeIcon').attr('class', isDark ? 'bi bi-sun' : 'bi bi-moon-stars');
        $('#themeLabel').text(isDark ? 'Modo Claro' : 'Modo Oscuro');
      }
      syncThemeButton();

      $('#btnToggleTheme').on('click', function (e) {
        e.preventDefault();
        if (window.SingTheme && typeof window.SingTheme.toggle === 'function') {
          window.SingTheme.toggle();
        } else {
          const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
          document.documentElement.setAttribute('data-theme', cur);
          localStorage.setItem('sing_theme', cur);
        }
        syncThemeButton();
      });

      window.addEventListener('sing:theme-change', syncThemeButton);

      // -----------------------------------------------------------------
      // 2. TOGGLE PARA MOSTRAR / OCULTAR CONTRASEÑA
      // -----------------------------------------------------------------
      $('#btnTogglePassword').on('click', function () {
        const input = $('#inputPassword');
        const icon = $('#iconEye');
        if (input.attr('type') === 'password') {
          input.attr('type', 'text');
          icon.removeClass('bi-eye').addClass('bi-eye-slash');
        } else {
          input.attr('type', 'password');
          icon.removeClass('bi-eye-slash').addClass('bi-eye');
        }
      });

      // -----------------------------------------------------------------
      // 3. SELECTOR DE TIPO DE PERFIL (Estadísticas, UTA, ESFAM, Clubdm)
      // -----------------------------------------------------------------
      const profileInfo = {
        estadisticas: {
          badge: "Estadísticas y Epidemiología",
          tagline: "Sistema de análisis de datos y reportes",
          title: "Sistema de Análisis de Datos y Estadísticas CIS",
          desc: "Vigilancia epidemiológica, consolidado de atenciones médicas y generación de informes oficiales.",
          statVal: "Instantáneo",
          statLabel: "Consolidados e Informes",
          btnText: "Iniciar Sesión en Estadísticas"
        },
        uta: {
          badge: "Unidad de Tuberculosis / GEOCIS",
          tagline: "Sistema Geoespacial y Control de Vectores",
          title: "Vigilancia Geoespacial y Vectores (GEOCIS)",
          desc: "Mapeo de focos activos de zancudo Aedes, seguimiento de oviposturas y vigilancia epidemiológica territorial.",
          statVal: "Geo-Mapeo",
          statLabel: "Vigilancia Activa",
          btnText: "Entrar a UTA (GEOCIS)"
        },
        esfam: {
          badge: "Estrategia de Salud Familiar",
          tagline: "Gestión y Fichas Familiares CIS",
          title: "Módulo Integral de Salud Familiar (ESFAM)",
          desc: "Caracterización de familias, censos de sectores, fichas familiares y seguimiento preventivo comunitario.",
          statVal: "Fichas",
          statLabel: "Familias y Sectores",
          btnText: "Entrar a ESFAM"
        },
        clubdm: {
          badge: "Club de Diabetes Mellitus",
          tagline: "Control y Monitoreo de Pacientes Crónicos",
          title: "Gestión de Pacientes Crónicos (Clubdm)",
          desc: "Control metabólico, citas programadas, recetas electrónicas y seguimiento a pacientes con diabetes e hipertensión.",
          statVal: "Crónicos",
          statLabel: "Monitoreo Integral",
          btnText: "Entrar a Clubdm"
        }
      };

      $('.cis-profile-btn').on('click', function () {
        $('.cis-profile-btn').removeClass('active');
        $(this).addClass('active');

        const profile = $(this).data('profile');
        $('#inputEntorno').val(profile);
        const notice = $('#profileNotice');
        const noticeText = $('#profileNoticeText');
        const info = profileInfo[profile] || profileInfo.estadisticas;

        $('#btnSubmitText').text(info.btnText);
        $('#slideBadgeText').text(info.badge);
        $('#slideTaglineText').text(info.tagline);
        $('#slideTitle').text(info.title);
        $('#slideDesc').text(info.desc);
        $('#slideStatVal').text(info.statVal);
        $('#slideStatLabel').text(info.statLabel);

        if (profile === 'estadisticas') {
          notice.hide();
        } else if (profile === 'uta') {
          noticeText.text('Módulo UTA (GEOCIS): Acceso habilitado en el puerto 8002.');
          notice.show();
        } else if (profile === 'esfam') {
          noticeText.text('Módulo ESFAM (Salud Familiar): Acceso habilitado en el puerto 8003.');
          notice.show();
        } else if (profile === 'clubdm') {
          noticeText.text('Módulo Clubdm (Diabetes Mellitus): Acceso habilitado en el puerto 8001.');
          notice.show();
        }
      });

      // Autocompletar credenciales de demostración
      $('#btnAutofillAdmin').on('click', function () {
        $('#inputEmail').val('admin@admin.com');
        $('#inputPassword').val('password');
        $('#loginAlert').hide();
      });

      // -----------------------------------------------------------------
      // 4. CARRUSEL AUTOMÁTICO DE 3 SEGUNDOS
      // -----------------------------------------------------------------
      const slidesContent = [
        {
          badge: "Estadisticas CIS San Miguel",
          tagline: "Sistema de analisis de datos",
          title: "Sistema de Analisis de Datos y Tecnologias",
          desc: "Gestiona tus horas médicas, recetas electrónicas y resultados de laboratorio de forma ágil, segura y confidencial.",
          statVal: "Instantáneo",
          statLabel: "Acceso a exámenes",
          extraLabel: "Atención oportuna • San Miguel"
        }
      ];

      const totalSlides = slidesContent.length;
      let currentSlide = 0;
      let slideInterval = 3000; // 3 segundos
      let isPlaying = false;
      let isHovered = false;
      let slideTimer = null;
      let progressTimer = null;
      let progress = 0;

      function renderSlide(index) {
        if (!slidesContent || slidesContent.length === 0) return;
        currentSlide = (index + totalSlides) % totalSlides;

        // Actualizar imágenes
        $('.cis-slide').removeClass('active');
        $(`.cis-slide[data-index="${currentSlide}"]`).addClass('active');

        // Actualizar puntos
        $('.cis-dot').removeClass('active');
        $(`.cis-dot[data-index="${currentSlide}"]`).addClass('active');

        // Actualizar contenido textual
        const d = slidesContent[currentSlide];
        if (d) {
          const currentProf = $('#inputEntorno').val() || 'estadisticas';
          const info = profileInfo[currentProf] || d;
          $('#slideBadgeText').text(info.badge);
          $('#slideTaglineText').text(info.tagline);
          $('#slideTitle').text(info.title);
          $('#slideDesc').text(info.desc);
          $('#slideStatVal').text(info.statVal);
          $('#slideStatLabel').text(info.statLabel);
          if (d.extraLabel) {
            $('#slideExtraLabel').text(d.extraLabel);
          }
        }

        resetProgress();
      }

      function resetProgress() {
        progress = 0;
        $('#progressBar').css('width', '0%');
      }

      function startTimer() {
        stopTimer();
        if (totalSlides <= 1 || !isPlaying || isHovered) return;
        if (!isPlaying || isHovered) return;

        const stepMs = 50;
        const totalSteps = slideInterval / stepMs;

        progressTimer = setInterval(function () {
          progress += (100 / totalSteps);
          if (progress > 100) progress = 100;
          $('#progressBar').css('width', progress + '%');
        }, stepMs);

        slideTimer = setInterval(function () {
          renderSlide(currentSlide + 1);
        }, slideInterval);
      }

      function stopTimer() {
        if (slideTimer) clearInterval(slideTimer);
        if (progressTimer) clearInterval(progressTimer);
      }

      $('#btnNextSlide').on('click', function () {
        renderSlide(currentSlide + 1);
        startTimer();
      });

      $('#btnPrevSlide').on('click', function () {
        renderSlide(currentSlide - 1);
        startTimer();
      });

      $('.cis-dot').on('click', function () {
        const idx = parseInt($(this).data('index'));
        renderSlide(idx);
        startTimer();
      });

      // Pausar al pasar el mouse por encima del panel derecho
      $('#cisPanelRight').on('mouseenter', function () {
        isHovered = true;
        $('#timerHoverPill').stop(true, true).fadeIn(150);
        stopTimer();
      }).on('mouseleave', function () {
        isHovered = false;
        $('#timerHoverPill').stop(true, true).fadeOut(150);
        startTimer();
      });

      // Botón Pausar / Reanudar
      $('#btnTogglePlay').on('click', function () {
        isPlaying = !isPlaying;
        if (isPlaying) {
          $('#iconPlayPause').attr('class', 'bi bi-pause-fill');
          $('#timerSpeedText').text('3s');
          startTimer();
        } else {
          $('#iconPlayPause').attr('class', 'bi bi-play-fill');
          $('#timerSpeedText').text('Pausado');
          stopTimer();
        }
      });

      // Iniciar el carrusel
      renderSlide(0);
      startTimer();

      // -----------------------------------------------------------------
      // 5. ENVÍO ASÍNCRONO DEL FORMULARIO Y REPRODUCCIÓN DEL VIDEO
      // -----------------------------------------------------------------
      const form = $('#formLogin');
      const btnSubmit = $('#btnLoginSubmit');
      const btnText = $('#btnSubmitText');
      const btnIcon = $('#btnSubmitIcon');
      const alertBox = $('#loginAlert');
      const alertText = $('#loginAlertText');

      const videoOverlay = $('#loginVideoOverlay');
      const videoElem = document.getElementById('introVideo');
      const welcomeName = $('#welcomeUserName');
      const btnSkip = $('#btnSkipVideo');

      let targetRedirect = "{{ route('dashboard') }}";
      let hasRedirected = false;

      function proceedToDashboard() {
        if (hasRedirected) return;
        hasRedirected = true;

        videoOverlay.css('opacity', '0');
        setTimeout(function () {
          window.location.href = targetRedirect;
        }, 300);
      }

      videoElem.addEventListener('ended', function () {
        proceedToDashboard();
      });

      btnSkip.on('click', function (e) {
        e.preventDefault();
        try { videoElem.pause(); } catch (err) { }
        proceedToDashboard();
      });

      form.on('submit', function (e) {
        e.preventDefault();

        alertBox.hide();
        btnSubmit.prop('disabled', true);
        btnText.text('Verificando acceso...');
        btnIcon.attr('class', 'spinner-border spinner-border-sm mr-1');

        $.ajax({
          url: form.attr('action'),
          type: 'POST',
          data: form.serialize(),
          dataType: 'json',
          headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content')
          },
          success: function (response) {
            if (response && response.success) {
              targetRedirect = response.redirect || targetRedirect;

              const modulosNombres = {
                estadisticas: 'Estadísticas',
                uta: 'UTA (GEOCIS)',
                esfam: 'ESFAM',
                clubdm: 'Club de Diabetes'
              };
              const modTitle = modulosNombres[response.entorno] || 'Estadísticas';

              if (response.user) {
                welcomeName.html('¡Bienvenido al Módulo <strong>' + modTitle + '</strong>, ' + response.user + '!');
              }

              // Iniciar secuencia de video a pantalla completa
              $('#cisMainLayout').css({
                'transform': 'scale(0.98)',
                'opacity': '0',
                'transition': 'all 0.3s ease'
              });

              setTimeout(function () {
                videoOverlay.addClass('active');

                videoElem.currentTime = 0;
                const playPromise = videoElem.play();
                if (playPromise !== undefined) {
                  playPromise.catch(function (err) {
                    console.warn('Autoplay bloqueado:', err);
                    videoElem.muted = true;
                    videoElem.play().catch(function () {
                      proceedToDashboard();
                    });
                  });
                }
              }, 250);

            } else {
              window.location.href = targetRedirect;
            }
          },
          error: function (xhr) {
            btnSubmit.prop('disabled', false);
            btnText.text('Iniciar Sesión');
            btnIcon.attr('class', 'bi bi-arrow-right');

            let errorMsg = 'No fue posible iniciar sesión. Verifica tus credenciales.';
            if (xhr.responseJSON) {
              if (xhr.responseJSON.errors && xhr.responseJSON.errors.email) {
                errorMsg = xhr.responseJSON.errors.email[0];
              } else if (xhr.responseJSON.message) {
                errorMsg = xhr.responseJSON.message;
              }
            }

            alertText.text(errorMsg);
            alertBox.css('display', 'flex');
            $('#inputPassword').focus();
          }
        });
      });

    });
  </script>
</body>

</html>