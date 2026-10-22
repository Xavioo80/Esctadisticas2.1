<!-- Paleta de Comandos Global (Command Palette - Ctrl + K) -->
<div class="sing-cmd-overlay" id="singCommandPalette" aria-hidden="true" role="dialog" aria-modal="true">
  <div class="sing-cmd-modal" onclick="event.stopPropagation()">
    <!-- Header con Buscador -->
    <div class="sing-cmd-header">
      <i class="bi bi-search cmd-search-icon"></i>
      <input type="text" class="sing-cmd-input" id="singCmdInput" placeholder="Escribe para buscar informes, bases de datos o comandos..." autocomplete="off" spellcheck="false">
      <span class="sing-cmd-badge-esc" title="Presiona Esc para cerrar">ESC</span>
    </div>

    <!-- Lista de Resultados Agrupados -->
    <ul class="sing-cmd-results" id="singCmdResults">
      <!-- Grupo 1: Acciones Frecuentes -->
      <li class="sing-cmd-group-label" data-group="acciones">Acciones Rápidas</li>
      
      <li>
        <a href="{{ route('ingresos.create') }}" class="sing-cmd-item" data-keywords="nuevo registro ingreso at1 paciente atencion consulta crear">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #22c55e; background: rgba(34, 197, 94, 0.12);">
              <i class="bi bi-plus-circle-fill"></i>
            </div>
            <span class="sing-cmd-item-title">Nuevo Registro AT-1</span>
          </div>
          <span class="sing-cmd-item-badge">Acción</span>
        </a>
      </li>

      <li>
        <a href="javascript:void(0)" class="sing-cmd-item" id="singCmdToggleTheme" data-keywords="modo oscuro modo claro cambiar tema dark light theme noche dia color">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #f59e0b; background: rgba(245, 158, 11, 0.12);">
              <i class="bi bi-moon-stars-fill"></i>
            </div>
            <span class="sing-cmd-item-title">Alternar Modo Claro / Oscuro</span>
          </div>
          <span class="sing-cmd-item-badge"><kbd>Alt+Shift+D</kbd></span>
        </a>
      </li>

      <li>
        <a href="javascript:void(0)" class="sing-cmd-item" id="singCmdAskAi" data-keywords="ia asistente inteligencia artificial chat bot ollama deepseek consulta pregunta dudas">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #8b5cf6; background: rgba(139, 92, 246, 0.12);">
              <i class="bi bi-robot"></i>
            </div>
            <span class="sing-cmd-item-title">Consultar con Asistente IA</span>
          </div>
          <span class="sing-cmd-item-badge">IA</span>
        </a>
      </li>

      <!-- Grupo 2: Informes Oficiales -->
      <li class="sing-cmd-group-label" data-group="informes">Informes y Reportes Estadísticos</li>
      
      <li>
        <a href="{{ route('informes.at2r-n') }}" class="sing-cmd-item" data-keywords="at2rn at2r-n at2r n informe mensual oficial atenciones consulta morbilidad">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #4d7cfe; background: rgba(77, 124, 254, 0.12);">
              <i class="bi bi-card-checklist"></i>
            </div>
            <span class="sing-cmd-item-title">Informe Mensual AT2-r N</span>
          </div>
          <span class="sing-cmd-item-badge">AT2-r N</span>
        </a>
      </li>

      <li>
        <a href="{{ route('informes.morbilidad') }}" class="sing-cmd-item" data-keywords="morbilidad cie10 cie-10 patologias diagnosticos enfermedades mensual">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #ec4899; background: rgba(236, 72, 153, 0.12);">
              <i class="bi bi-virus"></i>
            </div>
            <span class="sing-cmd-item-title">Informe de Morbilidad (CIE-10)</span>
          </div>
          <span class="sing-cmd-item-badge">Morbilidad</span>
        </a>
      </li>

      <li>
        <a href="{{ route('informes.hora-medico') }}" class="sing-cmd-item" data-keywords="hora medico horas consultas rendimiento productividad consolidado planilla hsc">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #06b6d4; background: rgba(6, 182, 212, 0.12);">
              <i class="bi bi-clock-history"></i>
            </div>
            <span class="sing-cmd-item-title">Informe Hora Médico</span>
          </div>
          <span class="sing-cmd-item-badge">Hora Médico</span>
        </a>
      </li>

      <li>
        <a href="{{ route('informes.notificacion_svs') }}" class="sing-cmd-item" data-keywords="svs notificacion semanal vigilancia epidemiologica alertas brotes">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #f59e0b; background: rgba(245, 158, 11, 0.12);">
              <i class="bi bi-file-earmark-medical-fill"></i>
            </div>
            <span class="sing-cmd-item-title">Notificación Semanal SVS</span>
          </div>
          <span class="sing-cmd-item-badge">SVS</span>
        </a>
      </li>

      <li>
        <a href="{{ route('informes.tb9') }}" class="sing-cmd-item" data-keywords="tb9 tuberculosis sintomaticos respiratorios bk baciloscopias">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #ef4444; background: rgba(239, 68, 68, 0.12);">
              <i class="bi bi-clipboard2-pulse"></i>
            </div>
            <span class="sing-cmd-item-title">Informe TB-9 (Tuberculosis)</span>
          </div>
          <span class="sing-cmd-item-badge">TB-9</span>
        </a>
      </li>

      <li>
        <a href="{{ route('informes.implantes') }}" class="sing-cmd-item" data-keywords="implantes jadelle subdermicos planificacion familiar anticonceptivos">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #14b8a6; background: rgba(20, 184, 166, 0.12);">
              <i class="bi bi-bandaid"></i>
            </div>
            <span class="sing-cmd-item-title">Informe de Implantes</span>
          </div>
          <span class="sing-cmd-item-badge">Implantes</span>
        </a>
      </li>

      <li>
        <a href="{{ route('informes.its') }}" class="sing-cmd-item" data-keywords="its vih sifilis transmision sexual infecciones sindromes">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #8b5cf6; background: rgba(139, 92, 246, 0.12);">
              <i class="bi bi-shield-plus"></i>
            </div>
            <span class="sing-cmd-item-title">Informe de ITS</span>
          </div>
          <span class="sing-cmd-item-badge">ITS</span>
        </a>
      </li>

      <li>
        <a href="{{ route('informes.alerta-semanal') }}" class="sing-cmd-item" data-keywords="alerta semanal brotes casos sospechosos dengue diarreas neumonias">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #f97316; background: rgba(249, 115, 22, 0.12);">
              <i class="bi bi-exclamation-triangle"></i>
            </div>
            <span class="sing-cmd-item-title">Alerta Semanal Epidemiológica</span>
          </div>
          <span class="sing-cmd-item-badge">Alerta</span>
        </a>
      </li>

      <li>
        <a href="{{ route('informes.trans2') }}" class="sing-cmd-item" data-keywords="trans2 trans-2 transfusiones sangre hemoderivados banco">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #e11d48; background: rgba(225, 29, 72, 0.12);">
              <i class="bi bi-activity"></i>
            </div>
            <span class="sing-cmd-item-title">Informe TRANS-2</span>
          </div>
          <span class="sing-cmd-item-badge">TRANS-2</span>
        </a>
      </li>

      <li>
        <a href="{{ route('informes.sm107') }}" class="sing-cmd-item" data-keywords="sm107 sm1-07 salud materna embarazadas partos control prenatal">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #0284c7; background: rgba(2, 132, 199, 0.12);">
              <i class="bi bi-heart-pulse"></i>
            </div>
            <span class="sing-cmd-item-title">Informe SM1-07 (Salud Materna)</span>
          </div>
          <span class="sing-cmd-item-badge">SM1-07</span>
        </a>
      </li>

      <li>
        <a href="{{ route('informes.sm2') }}" class="sing-cmd-item" data-keywords="sm2 salud materna planificacion metodos depoprovera orales">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #10b981; background: rgba(16, 185, 129, 0.12);">
              <i class="bi bi-hospital"></i>
            </div>
            <span class="sing-cmd-item-title">Informe SM-2 (Planificación)</span>
          </div>
          <span class="sing-cmd-item-badge">SM-2</span>
        </a>
      </li>

      <li>
        <a href="{{ route('informes.sm307') }}" class="sing-cmd-item" data-keywords="sm307 sm3-07 atencion parto puerperio nacido vivo">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #6366f1; background: rgba(99, 102, 241, 0.12);">
              <i class="bi bi-file-medical"></i>
            </div>
            <span class="sing-cmd-item-title">Informe SM3-07 (Partos y Puerperio)</span>
          </div>
          <span class="sing-cmd-item-badge">SM3-07</span>
        </a>
      </li>

      <li>
        <a href="{{ route('registrosat1') }}" class="sing-cmd-item" data-keywords="registros at1 tabla general ingresos base de datos atenciones">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #22c55e; background: rgba(34, 197, 94, 0.12);">
              <i class="bi bi-table"></i>
            </div>
            <span class="sing-cmd-item-title">Registros AT-1 (Tabla General)</span>
          </div>
          <span class="sing-cmd-item-badge">Registros</span>
        </a>
      </li>

      <!-- Grupo 3: Bases de Datos y Gestión -->
      <li class="sing-cmd-group-label" data-group="bases">Bases de Datos & Gestión</li>
      
      <li>
        <a href="{{ route('pacientes.index') }}" class="sing-cmd-item" data-keywords="pacientes dni identidad expediente nombres apellidos buscar directorio">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #4d7cfe; background: rgba(77, 124, 254, 0.12);">
              <i class="bi bi-person-vcard-fill"></i>
            </div>
            <span class="sing-cmd-item-title">Base de Pacientes</span>
          </div>
          <span class="sing-cmd-item-badge">Pacientes</span>
        </a>
      </li>

      <li>
        <a href="{{ route('medicos.index') }}" class="sing-cmd-item" data-keywords="medicos doctores personal salud codigo turno planilla horario">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #06b6d4; background: rgba(6, 182, 212, 0.12);">
              <i class="bi bi-person-badge-fill"></i>
            </div>
            <span class="sing-cmd-item-title">Directorio de Médicos</span>
          </div>
          <span class="sing-cmd-item-badge">Médicos</span>
        </a>
      </li>

      <li>
        <a href="{{ route('diagnosticos.index') }}" class="sing-cmd-item" data-keywords="diagnosticos cie10 cie-10 codigos condicionamiento catalogo">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #ec4899; background: rgba(236, 72, 153, 0.12);">
              <i class="bi bi-journal-medical"></i>
            </div>
            <span class="sing-cmd-item-title">Catálogo de Diagnósticos CIE-10</span>
          </div>
          <span class="sing-cmd-item-badge">Diagnósticos</span>
        </a>
      </li>

      <li>
        <a href="{{ route('adolescentes.index') }}" class="sing-cmd-item" data-keywords="adolescentes jovenes seguimiento ficha escolar control">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #8b5cf6; background: rgba(139, 92, 246, 0.12);">
              <i class="bi bi-people-fill"></i>
            </div>
            <span class="sing-cmd-item-title">Módulo Adolescentes</span>
          </div>
          <span class="sing-cmd-item-badge">Adolescentes</span>
        </a>
      </li>

      <li>
        <a href="{{ route('adulto-mayor.index') }}" class="sing-cmd-item" data-keywords="adulto mayor tercera edad 60 años geriatria control">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #e11d48; background: rgba(225, 29, 72, 0.12);">
              <i class="bi bi-heart-fill"></i>
            </div>
            <span class="sing-cmd-item-title">Módulo Adulto Mayor</span>
          </div>
          <span class="sing-cmd-item-badge">Adulto Mayor</span>
        </a>
      </li>

      <li>
        <a href="{{ route('colonias.index') }}" class="sing-cmd-item" data-keywords="colonias barrios sectores comunidades procedencia lugar">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #14b8a6; background: rgba(20, 184, 166, 0.12);">
              <i class="bi bi-geo-alt-fill"></i>
            </div>
            <span class="sing-cmd-item-title">Colonias y Comunidades</span>
          </div>
          <span class="sing-cmd-item-badge">Colonias</span>
        </a>
      </li>

      <li>
        <a href="{{ route('referencias.index') }}" class="sing-cmd-item" data-keywords="referencias contrareferencias hospitales traslados envio">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #f59e0b; background: rgba(245, 158, 11, 0.12);">
              <i class="bi bi-arrow-left-right"></i>
            </div>
            <span class="sing-cmd-item-title">Referencias y Contrareferencias</span>
          </div>
          <span class="sing-cmd-item-badge">Referencias</span>
        </a>
      </li>

      <!-- Grupo 4: Utilidades -->
      <li class="sing-cmd-group-label" data-group="utilidades">Herramientas y Utilidades</li>

      <li>
        <a href="{{ route('calendario_epi') }}" class="sing-cmd-item" data-keywords="calendario epidemiologico semanas se fecha eventos epi">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #06b6d4; background: rgba(6, 182, 212, 0.12);">
              <i class="bi bi-calendar3"></i>
            </div>
            <span class="sing-cmd-item-title">Calendario Epidemiológico</span>
          </div>
          <span class="sing-cmd-item-badge">Calendario</span>
        </a>
      </li>

      <li>
        <a href="{{ route('notas.index') }}" class="sing-cmd-item" data-keywords="notas tareas recordatorios bloc checklist pendientes sticky">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #f59e0b; background: rgba(245, 158, 11, 0.12);">
              <i class="bi bi-journal-check"></i>
            </div>
            <span class="sing-cmd-item-title">Bloc de Notas & Tareas</span>
          </div>
          <span class="sing-cmd-item-badge">Notas</span>
        </a>
      </li>

      <li>
        <a href="{{ route('documentacion.index') }}" class="sing-cmd-item" data-keywords="documentacion guias manuales normativas archivos pdf descargas">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #4d7cfe; background: rgba(77, 124, 254, 0.12);">
              <i class="bi bi-journal-text"></i>
            </div>
            <span class="sing-cmd-item-title">Documentación & Normativas</span>
          </div>
          <span class="sing-cmd-item-badge">Docs</span>
        </a>
      </li>

      <li>
        <a href="{{ route('alertas.index') }}" class="sing-cmd-item" data-keywords="alerta not enlaces externos sisur epidemiologia portales">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="color: #ef4444; background: rgba(239, 68, 68, 0.12);">
              <i class="bi bi-bell-fill"></i>
            </div>
            <span class="sing-cmd-item-title">Portal Alerta Not</span>
          </div>
          <span class="sing-cmd-item-badge">Alerta Not</span>
        </a>
      </li>

      <!-- Item Dinámico de Consulta a la IA cuando escribe algo -->
      <li id="singCmdAiFallback" style="display: none;">
        <a href="javascript:void(0)" class="sing-cmd-item" style="background: rgba(139, 92, 246, 0.15);">
          <div class="sing-cmd-item-left">
            <div class="sing-cmd-item-icon" style="background: var(--color-purple); color: #fff;">
              <i class="bi bi-stars"></i>
            </div>
            <span class="sing-cmd-item-title" id="singCmdAiFallbackText">Preguntar al Asistente IA sobre "..."</span>
          </div>
          <span class="sing-cmd-item-badge" style="background: var(--color-purple); color: #fff;"><kbd>↵ Enter</kbd></span>
        </a>
      </li>
    </ul>

    <!-- Footer con atajos de teclado -->
    <div class="sing-cmd-footer">
      <div class="sing-cmd-footer-keys">
        <span><kbd>↑</kbd> <kbd>↓</kbd> Navegar</span>
        <span><kbd>↵</kbd> Seleccionar</span>
        <span><kbd>ESC</kbd> Cerrar</span>
      </div>
      <span>Estadísticas <strong>1.7</strong></span>
    </div>
  </div>
</div>

<!-- Barra Superior Global de Progreso (Loader) -->
<div id="sing-top-loader"></div>

<!-- Contenedor Global de Toasts Modernos -->
<div id="sing-toast-container" aria-live="polite" aria-atomic="true"></div>

<!-- Script del Módulo SingUI y Command Palette -->
<script>
(function() {
  'use strict';

  // ── MÓDULO SING UI GLOBAL ───────────────────────────────────────────
  window.SingUI = {
    // 1. Resaltado en Cruz para Tablas Clínicas (Ultra optimizado: Fila + Columna activa sin tocar encabezados)
    initCrosshair: function(selector) {
      var sel = selector || '.sing-table-excel, .table-crosshair';
      var lastCol = -1;
      var lastTable = null;
      
      document.addEventListener('mouseover', function(e) {
        var td = e.target.closest('tbody td');
        if (!td) return;
        var table = td.closest(sel);
        if (!table) return;

        var colIdx = td.cellIndex;
        if (colIdx === undefined || colIdx === null || (lastCol === colIdx && lastTable === table)) return;
        lastCol = colIdx;
        lastTable = table;

        // Limpiar resaltado previo solo en tbody
        var prevHov = table.querySelectorAll('tbody td.col-hover');
        for (var i = 0; i < prevHov.length; i++) {
          prevHov[i].classList.remove('col-hover');
        }

        // Iluminar únicamente las celdas del cuerpo (tbody), jamás los thead th
        var tbody = table.tBodies[0];
        if (!tbody) return;
        var rows = tbody.rows;
        // Limitar a máximo 250 filas visibles en el viewport para 60 FPS garantizados
        var maxRows = Math.min(rows.length, 300);
        for (var r = 0; r < maxRows; r++) {
          var cell = rows[r].cells[colIdx];
          if (cell) cell.classList.add('col-hover');
        }
      }, { passive: true });

      document.addEventListener('mouseout', function(e) {
        var td = e.target.closest('tbody td');
        if (!td) return;
        var table = td.closest(sel);
        if (!table) return;

        var related = e.relatedTarget ? e.relatedTarget.closest(sel) : null;
        if (related !== table) {
          lastCol = -1;
          lastTable = null;
          var prevHov = table.querySelectorAll('tbody td.col-hover');
          for (var i = 0; i < prevHov.length; i++) {
            prevHov[i].classList.remove('col-hover');
          }
        }
      }, { passive: true });
    },

    // 2. Prefetcher Inteligente de Vistas al hacer Hover (Carga instantánea de páginas)
    initQuickNav: function() {
      document.addEventListener('mouseover', function(e) {
        var a = e.target.closest('.app-sidebar a[href], .navbar-quick-action[href], .sing-cmd-item[href]');
        if (!a || !a.href || a.target || a.href.includes('#') || a.href.includes('logout') || a.dataset.prefetched) return;
        a.dataset.prefetched = '1';
        try {
          var link = document.createElement('link');
          link.rel = 'prefetch';
          link.href = a.href;
          document.head.appendChild(link);
        } catch(e) {}
      }, { passive: true });
    },

    initZeroFade: function() {
      // Delegado a CSS para 0ms de bloqueo de hilo principal
    },

    // 3. Barra Superior de Progreso (Loader)
    loader: {
      el: null,
      getEl: function() {
        if (!this.el) this.el = document.getElementById('sing-top-loader');
        return this.el;
      },
      start: function() {
        var bar = this.getEl();
        if (!bar) return;
        bar.style.opacity = '1';
        bar.style.width = '30%';
      },
      set: function(percent) {
        var bar = this.getEl();
        if (!bar) return;
        bar.style.width = percent + '%';
      },
      done: function() {
        var bar = this.getEl();
        if (!bar) return;
        bar.style.width = '100%';
        setTimeout(function() {
          bar.style.opacity = '0';
          setTimeout(function() {
            bar.style.width = '0%';
          }, 300);
        }, 200);
      }
    }
  };

  // ── MÓDULO SING TOAST (Notificaciones Flotantes) ─────────────────────
  window.SingToast = {
    container: null,
    getContainer: function() {
      if (!this.container) this.container = document.getElementById('sing-toast-container');
      return this.container;
    },
    show: function(options) {
      var opts = Object.assign({
        title: 'Notificación',
        message: '',
        type: 'info', // 'success', 'info', 'warning', 'danger'
        duration: 4000
      }, options);

      var container = this.getContainer();
      if (!container) return;

      var toast = document.createElement('div');
      toast.className = 'sing-toast ' + opts.type;

      var iconMap = {
        success: 'bi-check-circle-fill',
        info: 'bi-info-circle-fill',
        warning: 'bi-exclamation-triangle-fill',
        danger: 'bi-x-circle-fill'
      };
      var iconClass = iconMap[opts.type] || iconMap.info;

      toast.innerHTML = 
        '<div class="sing-toast-icon ' + opts.type + '"><i class="bi ' + iconClass + '"></i></div>' +
        '<div class="sing-toast-body">' +
          '<div class="sing-toast-title">' + opts.title + '</div>' +
          (opts.message ? '<div class="sing-toast-message">' + opts.message + '</div>' : '') +
        '</div>' +
        '<button type="button" class="sing-toast-close" title="Cerrar">&times;</button>' +
        '<div class="sing-toast-progress" style="animation-duration: ' + opts.duration + 'ms;"></div>';

      container.appendChild(toast);

      // Entrada suave
      requestAnimationFrame(function() {
        toast.classList.add('show');
      });

      var timer = setTimeout(function() {
        dismiss();
      }, opts.duration);

      function dismiss() {
        clearTimeout(timer);
        toast.classList.remove('show');
        setTimeout(function() {
          if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 300);
      }

      toast.querySelector('.sing-toast-close').addEventListener('click', dismiss);
    }
  };

  // ── CONTROLADOR DE LA PALETA DE COMANDOS (COMMAND PALETTE) ───────────
  var cmdOverlay = document.getElementById('singCommandPalette');
  var cmdInput   = document.getElementById('singCmdInput');
  var cmdResults = document.getElementById('singCmdResults');
  var aiFallback = document.getElementById('singCmdAiFallback');
  var aiFallbackText = document.getElementById('singCmdAiFallbackText');

  window.abrirCommandPalette = function() {
    if (!cmdOverlay) return;
    cmdOverlay.classList.add('active');
    cmdOverlay.setAttribute('aria-hidden', 'false');
    if (cmdInput) {
      cmdInput.value = '';
      filtrarComandos('');
      setTimeout(function() { cmdInput.focus(); }, 60);
    }
  };

  window.cerrarCommandPalette = function() {
    if (!cmdOverlay) return;
    cmdOverlay.classList.remove('active');
    cmdOverlay.setAttribute('aria-hidden', 'true');
  };

  if (cmdOverlay) {
    cmdOverlay.addEventListener('click', function(e) {
      if (e.target === cmdOverlay) {
        cerrarCommandPalette();
      }
    });
  }

  // Filtrado reactivo en la paleta
  function filtrarComandos(query) {
    var q = query.toLowerCase().trim();
    var items = cmdResults.querySelectorAll('.sing-cmd-item:not(#singCmdAiFallback a)');
    var labels = cmdResults.querySelectorAll('.sing-cmd-group-label');
    var matchCount = 0;

    items.forEach(function(item) {
      var keywords = (item.getAttribute('data-keywords') || '').toLowerCase();
      var title = item.querySelector('.sing-cmd-item-title').textContent.toLowerCase();
      var li = item.closest('li');

      if (!q || title.indexOf(q) !== -1 || keywords.indexOf(q) !== -1) {
        li.style.display = '';
        matchCount++;
      } else {
        li.style.display = 'none';
      }
      item.classList.remove('active');
    });

    // Controlar visibilidad de encabezados de grupo
    labels.forEach(function(label) {
      var groupKey = label.getAttribute('data-group');
      var nextGroup = label.nextElementSibling;
      var hasVisible = false;

      while (nextGroup && !nextGroup.classList.contains('sing-cmd-group-label')) {
        if (nextGroup.style.display !== 'none' && nextGroup.id !== 'singCmdAiFallback') {
          hasVisible = true;
          break;
        }
        nextGroup = nextGroup.nextElementSibling;
      }
      label.style.display = hasVisible ? '' : 'none';
    });

    // Fallback de IA si escribe algo
    if (q.length > 1) {
      aiFallback.style.display = '';
      aiFallbackText.textContent = 'Preguntar a la IA sobre: "' + query + '"';
      if (matchCount === 0) {
        aiFallback.querySelector('.sing-cmd-item').classList.add('active');
      }
    } else {
      aiFallback.style.display = 'none';
    }

    // Seleccionar el primer resultado visible
    var firstVisible = cmdResults.querySelector('li:not([style*="display: none"]) .sing-cmd-item');
    if (firstVisible) {
      firstVisible.classList.add('active');
    }
  }

  if (cmdInput) {
    cmdInput.addEventListener('input', function() {
      filtrarComandos(this.value);
    });

    // Navegación con flechas del teclado
    cmdInput.addEventListener('keydown', function(e) {
      var visibleItems = Array.from(cmdResults.querySelectorAll('li:not([style*="display: none"]) .sing-cmd-item'));
      if (!visibleItems.length) return;

      var currentIdx = visibleItems.findIndex(function(el) { return el.classList.contains('active'); });

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        var nextIdx = (currentIdx + 1) % visibleItems.length;
        if (currentIdx >= 0) visibleItems[currentIdx].classList.remove('active');
        visibleItems[nextIdx].classList.add('active');
        visibleItems[nextIdx].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        var prevIdx = (currentIdx - 1 + visibleItems.length) % visibleItems.length;
        if (currentIdx >= 0) visibleItems[currentIdx].classList.remove('active');
        visibleItems[prevIdx].classList.add('active');
        visibleItems[prevIdx].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        var activeItem = visibleItems[currentIdx] || visibleItems[0];
        if (activeItem) {
          if (activeItem.closest('#singCmdAiFallback')) {
            var q = cmdInput.value.trim();
            cerrarCommandPalette();
            if (typeof window.abrirChatIA === 'function') window.abrirChatIA(q);
          } else {
            activeItem.click();
          }
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        cerrarCommandPalette();
      }
    });
  }

  // Atajo global Ctrl + K / Cmd + K
  document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (cmdOverlay.classList.contains('active')) {
        cerrarCommandPalette();
      } else {
        abrirCommandPalette();
      }
    } else if (e.key === 'Escape' && cmdOverlay && cmdOverlay.classList.contains('active')) {
      cerrarCommandPalette();
    }
  });

  // Conectar acción de alternar tema en la paleta
  var themeAction = document.getElementById('singCmdToggleTheme');
  if (themeAction) {
    themeAction.addEventListener('click', function(e) {
      e.preventDefault();
      cerrarCommandPalette();
      if (typeof window.SingTheme !== 'undefined' && typeof window.SingTheme.toggle === 'function') {
        window.SingTheme.toggle();
      } else {
        var curr = document.documentElement.getAttribute('data-theme') || 'dark';
        var next = curr === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('sing_theme', next);
      }
      window.SingToast.show({
        title: 'Tema Cambiado',
        message: 'Modo visual actualizado correctamente.',
        type: 'info'
      });
    });
  }

  // Conectar acción de Asistente IA en la paleta
  var askAiAction = document.getElementById('singCmdAskAi');
  if (askAiAction) {
    askAiAction.addEventListener('click', function(e) {
      e.preventDefault();
      cerrarCommandPalette();
      if (typeof window.abrirChatIA === 'function') {
        window.abrirChatIA();
      }
    });
  }

  // Click en el fallback de IA
  if (aiFallback) {
    aiFallback.addEventListener('click', function(e) {
      e.preventDefault();
      var q = cmdInput ? cmdInput.value.trim() : '';
      cerrarCommandPalette();
      if (typeof window.abrirChatIA === 'function') {
        window.abrirChatIA(q);
      }
    });
  }

  // Inicializar Ergonomía de Tablas y Prefetching al cargar el DOM
  document.addEventListener('DOMContentLoaded', function() {
    window.SingUI.initCrosshair();
    window.SingUI.initQuickNav();
  });

})();
</script>
