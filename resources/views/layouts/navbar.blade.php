<!-- Top Navigation Bar -->
<header class="app-navbar">
  <div class="navbar-left">
    <!-- Sidebar Toggle Button -->
    <button type="button" class="navbar-toggle-btn" data-toggle="sidebar" title="Alternar Menú">
      <i class="bi bi-list"></i>
    </button>

    <!-- Botón Alerta Not a la izquierda del buscador -->
    <a href="{{ route('alertas.index') }}" class="btn-navbar-alerta-not" title="Alerta Not - Portal y Herramientas Integradas">
      <i class="bi bi-bell-fill"></i>
      <span>Alerta Not</span>
    </a>

    <!-- Search Bar con integración de Asistente IA -->
    <div class="navbar-search">
      <i class="bi bi-search navbar-search-icon"></i>
      <input type="text" placeholder="Pregunta a la IA o busca en Estadísticas (Ctrl + K)..." id="globalSearchInput">
      <button type="button" class="btn-search-ai-trigger" id="btnNavbarAiTrigger" title="Consultar con Asistente IA (Enter)">
        <i class="bi bi-robot"></i>
        <span>IA</span>
      </button>
    </div>
  </div>

  <div class="navbar-right">
    <!-- Acceso rápido: Ingresos AT-1 (index) -->
    <a href="{{ route('ingresos.index') }}" class="navbar-action-btn" title="Ingresos AT-1" style="text-decoration:none; width:32px; height:32px; border-radius:var(--radius-sm,6px); display:inline-flex; align-items:center; justify-content:center;">
      <i class="bi bi-file-earmark-medical-fill" style="font-size: 1.25rem; color: var(--text-primary); line-height: 1;"></i>
    </a>

    <!-- Acceso rápido: Registros AT1 -->
    <a href="{{ route('registrosat1') }}" class="navbar-action-btn" title="Registros AT-1" style="text-decoration:none; width:32px; height:32px; border-radius:var(--radius-sm,6px); display:inline-flex; align-items:center; justify-content:center;">
      <i class="bi bi-table" style="font-size: 1.25rem; color: var(--text-primary); line-height: 1;"></i>
    </a>

    <!-- Acceso rápido: Informes AT1 -->
    <a href="{{ route('informesat1') }}" class="navbar-action-btn" title="Informes AT-1" style="text-decoration:none; width:32px; height:32px; border-radius:var(--radius-sm,6px); display:inline-flex; align-items:center; justify-content:center;">
      <i class="bi bi-file-earmark-bar-graph-fill" style="font-size: 1.25rem; color: var(--color-primary); line-height: 1;"></i>
    </a>

    <!-- Quick Add New Record Button (Green with Plus Icon) -->
    <a href="{{ route('ingresos.create') }}" class="btn-navbar-add-green" title="Nuevo Registro (AT-1)">
      <i class="bi bi-plus-lg" style="font-size: 1.15rem;"></i>
    </a>

    <!-- Quick Bloc de Notas & Tareas Button -->
    <a href="{{ route('notas.index') }}" class="navbar-action-btn" title="Bloc de Notas & Gestor de Tareas" style="text-decoration: none; width:32px; height:32px; display:inline-flex; align-items:center; justify-content:center;">
      <i class="bi bi-journal-text" style="font-size: 1.15rem; color: var(--text-primary);"></i>
    </a>

    <!-- Acceso rápido: Correo Gmail en Ventana Popup -->
    <button type="button" class="navbar-action-btn btn-navbar-gmail" onclick="abrirPopupGmail()" title="Correo Gmail (estadisticacissanmiguel@gmail.com)" style="border:none; background:transparent; width:32px; height:32px; border-radius:var(--radius-sm,6px); display:inline-flex; align-items:center; justify-content:center; cursor:pointer;">
      <i class="bi bi-envelope-at-fill" style="font-size: 1.25rem; color: #ea4335; line-height: 1;"></i>
    </button>

    <!-- Quick Theme Switcher Button -->
    <button type="button" class="theme-toggle-btn" data-toggle="theme" title="Alternar Modo Claro / Oscuro (Alt+Shift+D)">
      <i class="bi bi-sun-fill icon-sun"></i>
      <i class="bi bi-moon-stars-fill icon-moon"></i>
    </button>

    <!-- Notifications Dropdown (Campana del Header Principal) -->
    <div class="dropdown">
      <button type="button" class="navbar-action-btn" id="navbar-bell-btn" data-toggle="dropdown" data-display="static" aria-haspopup="true" aria-expanded="false" title="Notificaciones y Notas adhesivas" style="position: relative;">
        <i class="bi bi-bell" style="font-size: 1.35rem;"></i>
        <span class="navbar-bell-badge" id="navbar-bell-count" style="display: none;">0</span>
      </button>
      <div class="dropdown-menu dropdown-menu-right" id="navbar-bell-dropdown">
        <!-- Header con diseño premium -->
        <div class="fsn-bell-header">
          <div class="d-flex align-items-center gap-2">
            <div class="fsn-bell-icon-box">
              <i class="bi bi-bell-fill"></i>
            </div>
            <div>
              <div class="fsn-bell-title">Notificaciones & Notas</div>
              <small class="text-muted" style="font-size: 0.70rem; display: block; line-height: 1;">Alertas y notas fijadas</small>
            </div>
          </div>
          <span class="fsn-pill-count" id="navbar-bell-badge-text">0 Activas</span>
        </div>
        
        <!-- Lista dinámica de tarjetas de notas fijadas / alertas -->
        <div id="navbar-pinned-notes-list" class="fsn-bell-list">
          <div class="fsn-bell-empty" id="navbar-bell-empty">
            <div class="fsn-empty-icon">
              <i class="bi bi-check2-circle"></i>
            </div>
            <div class="font-weight-bold mb-1" style="font-size: 0.84rem; color: var(--text-primary);">¡Todo al día!</div>
            <small class="text-muted" style="font-size: 0.72rem;">No tienes alertas ni notas fijadas en este momento</small>
          </div>
        </div>

        <!-- Footer estilizado con acciones directas -->
        <div class="fsn-bell-footer">
          <button type="button" class="fsn-btn-restore" id="btn-restore-all-notes" onclick="window.mostrarNotasFlotantes();" style="display: none;">
            <i class="bi bi-window-stack mr-1"></i> Mostrar todas
          </button>
          <a href="{{ route('notas.index') }}" class="fsn-link-board ml-auto">
            <span>Ver Tablero</span>
            <i class="bi bi-arrow-right"></i>
          </a>
        </div>
      </div>
    </div>

    <!-- User Profile Menu -->
    <div class="dropdown" id="navbar-user-dropdown-parent">
      <button type="button" class="navbar-user navbar-user-btn" id="navbar-user-btn" data-toggle="dropdown" data-display="static" aria-haspopup="true" aria-expanded="false" style="background: transparent; border: none; padding: 0.2rem 0.4rem; border-radius: var(--radius-sm, 6px); display: inline-flex; align-items: center; cursor: pointer; transition: background var(--transition-fast);">
        <div class="navbar-user-avatar d-flex align-items-center justify-content-center" style="background: linear-gradient(135deg, var(--color-primary), #6366f1); color: #fff; font-weight: 700; font-size: 0.85rem; width: 34px; height: 34px; border-radius: 50%; box-shadow: 0 2px 8px rgba(var(--color-primary-rgb), 0.35); flex-shrink: 0;">
          {{ strtoupper(substr(Auth::user()->name ?? 'U', 0, 1)) }}
        </div>
        <div class="navbar-user-details ml-2 text-left" style="display: none; @media(min-width: 768px){ display: flex; flex-direction: column; }">
          <span class="navbar-user-name" style="font-size: 0.82rem; font-weight: 600; color: var(--text-primary); line-height: 1.2;">{{ Auth::user()->name ?? 'Usuario' }}</span>
          <span class="navbar-user-role" style="font-size: 0.68rem; color: var(--text-muted); line-height: 1.2;">{{ ucfirst(Auth::user()->role ?? 'Personal') }}</span>
        </div>
        <i class="bi bi-chevron-down ml-1" style="font-size: 0.72rem; color: var(--text-muted); transition: transform 0.2s ease;"></i>
      </button>

      <div class="dropdown-menu dropdown-menu-right" id="navbar-user-dropdown" aria-labelledby="navbar-user-btn">
        <!-- Header del Perfil -->
        <div class="dropdown-header py-2 px-3" style="background: var(--bg-subtle); border-bottom: 1px solid var(--border-color);">
          <div class="d-flex align-items-center gap-2">
            <div class="d-flex align-items-center justify-content-center" style="background: linear-gradient(135deg, var(--color-primary), #6366f1); color: #fff; font-weight: 700; font-size: 0.85rem; width: 32px; height: 32px; border-radius: 50%; flex-shrink: 0;">
              {{ strtoupper(substr(Auth::user()->name ?? 'U', 0, 1)) }}
            </div>
            <div class="overflow-hidden">
              <div class="font-weight-bold text-truncate" style="font-size: 0.84rem; color: var(--text-primary);">{{ Auth::user()->name ?? 'Usuario' }}</div>
              <div class="text-muted text-truncate" style="font-size: 0.70rem; line-height: 1;">{{ Auth::user()->email ?? '' }}</div>
            </div>
          </div>
          <div class="mt-2 d-flex align-items-center justify-content-between">
            <span class="badge badge-subtle-primary" style="font-size: 0.65rem; text-transform: capitalize;">{{ Auth::user()->role ?? 'Personal' }}</span>
            <span class="badge badge-subtle-success" style="font-size: 0.65rem;">En línea</span>
          </div>
        </div>

        <div class="py-1">
          <a href="{{ route('customization') }}" class="dropdown-item py-2 px-3">
            <i class="bi bi-sliders mr-2 text-primary"></i> Personalización & Tema
          </a>
          <a href="#" class="dropdown-item py-2 px-3" onclick="SingTheme.toggle(); return false;">
            <i class="bi bi-moon-stars mr-2 text-warning"></i> Cambiar Modo Claro/Oscuro
          </a>
          @if(Auth::check() && Auth::user()->isAdmin())
          <a href="{{ route('admin.users.index') }}" class="dropdown-item py-2 px-3">
            <i class="bi bi-people-fill mr-2 text-info"></i> Usuarios & Roles
          </a>
          @endif
          <a href="{{ route('login') }}" class="dropdown-item py-2 px-3" style="color: var(--color-primary); font-weight: 600;">
            <i class="bi bi-grid-fill mr-2 text-primary"></i> Portal de Módulos
          </a>
        </div>

        <div class="dropdown-divider my-0" style="border-color: var(--border-color);"></div>

        <div class="p-1">
          <form method="POST" action="{{ route('logout') }}" id="formNavbarLogout">
            @csrf
            <button type="submit" class="dropdown-item py-2 px-3 rounded" style="color: var(--color-danger); width: 100%; text-align: left; background: none; border: none; cursor: pointer;">
              <i class="bi bi-box-arrow-right mr-2" style="color: var(--color-danger);"></i> Cerrar Sesión
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</header>

<script>
  // Manejador ultra-confiable para desplegar el menú de usuario con animación 60fps
  document.addEventListener('DOMContentLoaded', function() {
    const userBtn = document.getElementById('navbar-user-btn');
    const userDropdownParent = document.getElementById('navbar-user-dropdown-parent');
    const userDropdownMenu = document.getElementById('navbar-user-dropdown');

    if (userBtn && userDropdownParent && userDropdownMenu) {
      userBtn.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();

        // Cerrar otros dropdowns si estuvieran abiertos
        document.querySelectorAll('.dropdown').forEach(function(d) {
          if (d !== userDropdownParent) d.classList.remove('show');
        });
        document.querySelectorAll('.dropdown-menu').forEach(function(m) {
          if (m !== userDropdownMenu) m.classList.remove('show');
        });

        const isShown = userDropdownParent.classList.contains('show');
        if (isShown) {
          userDropdownParent.classList.remove('show');
          userDropdownMenu.classList.remove('show');
        } else {
          userDropdownParent.classList.add('show');
          userDropdownMenu.classList.add('show');
        }
      });

      // Cerrar al hacer clic en cualquier lugar fuera
      document.addEventListener('click', function(e) {
        if (!userDropdownParent.contains(e.target)) {
          userDropdownParent.classList.remove('show');
          userDropdownMenu.classList.remove('show');
        }
      });
    }

    // ── Integración del Buscador con Asistente IA ──
    const searchInput = document.getElementById('globalSearchInput');
    const aiTriggerBtn = document.getElementById('btnNavbarAiTrigger');

    if (searchInput) {
      searchInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          const query = searchInput.value.trim();
          if (typeof window.abrirChatIA === 'function') {
            window.abrirChatIA(query);
            searchInput.value = '';
          }
        }
      });
    }

    if (aiTriggerBtn) {
      aiTriggerBtn.addEventListener('click', function(e) {
        e.preventDefault();
        const query = searchInput ? searchInput.value.trim() : '';
        if (typeof window.abrirChatIA === 'function') {
          window.abrirChatIA(query);
          if (searchInput) searchInput.value = '';
        }
      });
    }

    // Atajo global de teclado Ctrl + K para abrir IA
    document.addEventListener('keydown', function(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (typeof window.abrirChatIA === 'function') {
          window.abrirChatIA();
        }
      }
    });
  });
</script>
