<!-- Modal Asistente de IA (Ollama + Tools + RAG) -->
<div class="modal fade" id="aiChatModal" tabindex="-1" role="dialog" aria-labelledby="aiChatModalLabel" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered ai-modal-dialog" role="document">
    <div class="modal-content ai-modal-content">
      
      <!-- Header del Modal -->
      <div class="ai-modal-header">
        <div class="ai-header-brand">
          <div class="ai-header-icon">
            <i class="bi bi-robot"></i>
          </div>
          <div>
            <div class="ai-header-title">Asistente IA - Estadísticas 1.7</div>
            <div class="ai-header-subtitle">Consultas de datos en vivo & conocimiento del sistema</div>
          </div>
        </div>

        <div class="d-flex align-items-center gap-2">
          <!-- Selector de Versión (V1 Clásico vs V2 Enterprise SDK) -->
          <div class="ai-version-toggle me-1">
            <button type="button" id="btnVersionV1" class="btn-version-pill active" onclick="window.setAiEngineVersion('v1')" title="Motor V1 Clásico">
              V1 Clásico
            </button>
            <button type="button" id="btnVersionV2" class="btn-version-pill" onclick="window.setAiEngineVersion('v2')" title="Motor V2 Enterprise SDK (Multi-Provider, MCP, Boost Cache)">
              ✨ V2 Enterprise
            </button>
          </div>

          <!-- Indicador de Estado Cloud AI -->
          <div id="aiStatusBadge" class="ai-status-indicator ai-status-offline" title="Verificando conexión Cloud...">
            <span class="ai-status-dot"></span>
            <span id="aiStatusText">Gemini Cloud</span>
          </div>

          <!-- Botón Cerrar Modal con diseño personalizado -->
          <button type="button" class="btn-ai-modal-close" data-dismiss="modal" data-bs-dismiss="modal" aria-label="Cerrar" title="Cerrar asistente">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
      </div>

      <!-- Cuerpo del Modal: Sidebar + Chat -->
      <div class="ai-modal-body">
        
        <!-- Sidebar de Conversaciones Previas -->
        <div class="ai-chat-sidebar">
          <div class="ai-sidebar-top d-flex align-items-center gap-2">
            <button type="button" class="btn-ai-new-chat flex-grow-1" id="btnAiNewChat" title="Iniciar nueva consulta">
              <i class="bi bi-plus-lg"></i>
              <span>Nueva consulta</span>
            </button>
            <button type="button" class="btn-ai-clear-history" id="btnAiClearAll" title="Limpiar todo el historial de chats">
              <i class="bi bi-trash3"></i>
            </button>
          </div>
          <div class="ai-conversations-list" id="aiConversationsList">
            <!-- Renderizado dinámico de hilos -->
          </div>
        </div>

        <!-- Área Principal de Mensajes -->
        <div class="ai-chat-main">
          
          <div class="ai-messages-container" id="aiMessagesContainer">
            <!-- Empty state inicial -->
            <div class="ai-empty-state" id="aiEmptyState">
              <div class="ai-empty-icon">
                <i class="bi bi-chat-heart-fill"></i>
              </div>
              <h5>¿En qué puedo ayudarte hoy?</h5>
              <p>Puedes hacerme preguntas sobre datos reales del sistema, médicos, consultas diarias o conceptos e índices estadísticos.</p>
              
              <div class="ai-suggestion-chips">
                <div class="ai-suggestion-chip" onclick="window.enviarSugerenciaIA('¿Cuántas atenciones médicas se han registrado este mes?')">
                  <i class="bi bi-graph-up-arrow text-primary"></i>
                  <span>¿Cuántas atenciones médicas se han registrado este mes?</span>
                </div>
                <div class="ai-suggestion-chip" onclick="window.enviarSugerenciaIA('¿Cuáles son los médicos activos y sus jornadas de atención?')">
                  <i class="bi bi-person-badge text-info"></i>
                  <span>¿Cuáles son los médicos activos y sus jornadas de atención?</span>
                </div>
                <div class="ai-suggestion-chip" onclick="window.enviarSugerenciaIA('¿Cuáles son los 5 diagnósticos CIE-10 más frecuentes?')">
                  <i class="bi bi-clipboard2-pulse text-danger"></i>
                  <span>¿Cuáles son los 5 diagnósticos CIE-10 más frecuentes?</span>
                </div>
                <div class="ai-suggestion-chip" onclick="window.enviarSugerenciaIA('¿Cómo se calcula la proporción de primeras consultas vs subsecuentes?')">
                  <i class="bi bi-question-circle text-warning"></i>
                  <span>¿Cómo se calcula la proporción de primeras consultas vs subsecuentes?</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Footer con Input de Texto -->
          <div class="ai-chat-footer position-relative">
            <!-- Banner de Estado de Reconocimiento de Voz -->
            <div id="aiVoiceBanner" class="ai-voice-status-banner d-none">
              <span><i class="bi bi-mic-fill me-2"></i> Escuchando tu voz... habla con claridad</span>
              <button type="button" class="btn btn-sm btn-light py-0 px-2 fw-bold" onclick="window.stopSpeechRecognition()">Terminar</button>
            </div>

            <!-- Contenedor de Autocompletado Predictivo (Typeahead Chips) -->
            <div id="aiTypeaheadContainer" class="ai-typeahead-container d-none"></div>

            <form id="aiChatForm" class="ai-input-form" onsubmit="window.handleAiSubmit(event)">
              <button type="button" class="btn-ai-mic me-1" id="btnAiMic" onclick="window.toggleSpeechRecognition()" title="Dictar por voz (Web Speech API)">
                <i class="bi bi-mic-fill"></i>
              </button>
              <input type="text" 
                     id="aiChatInput" 
                     class="ai-chat-input" 
                     placeholder="Escribe o habla aquí... (ej. 'rendimiento de mayo de Varela' o 'casos de dengue')" 
                     autocomplete="off">
              <button type="submit" class="btn-ai-send" id="btnAiSend" title="Enviar mensaje">
                <i class="bi bi-send-fill"></i>
              </button>
            </form>

            <div class="ai-model-picker">
              <span><i class="bi bi-cpu mr-1"></i> Modelo LLM:</span>
              <select id="aiModelSelect" class="ai-model-select">
                <option value="">Detectando...</option>
              </select>
            </div>
          </div>

        </div>

      </div>

    </div>
  </div>
</div>

<!-- Scripts del Asistente de IA -->
<script>
(function() {
  let currentConversationId = null;
  let isAiResponding = false;
  let availableModels = [];

  // ── Inicialización y Carga de Estado ──
  document.addEventListener('DOMContentLoaded', function() {
    verificarEstadoIA();
    cargarHistorialConversaciones();

    // Event listener para el botón de nuevo chat
    const btnNewChat = document.getElementById('btnAiNewChat');
    if (btnNewChat) {
      btnNewChat.addEventListener('click', function() {
        iniciarNuevoChat();
      });
    }

    // Event listener para limpiar todo el historial
    const btnClearAll = document.getElementById('btnAiClearAll');
    if (btnClearAll) {
      btnClearAll.addEventListener('click', function() {
        if (confirm('¿Estás seguro de que deseas eliminar todo el historial de conversaciones? Esta acción no se puede deshacer.')) {
          const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
          fetch('{{ route("ai.clear_conversations") }}', {
            method: 'DELETE',
            headers: {
              'X-CSRF-TOKEN': csrfToken,
              'X-Requested-With': 'XMLHttpRequest'
            }
          })
          .then(res => res.json())
          .then(() => {
            iniciarNuevoChat();
            cargarHistorialConversaciones();
          })
          .catch(err => {
            console.error('Error al limpiar historial:', err);
          });
        }
      });
    }

    // Foco en el input cuando se abre el modal
    const aiModalEl = document.getElementById('aiChatModal');
    if (aiModalEl) {
      aiModalEl.addEventListener('shown.bs.modal', function () {
        const input = document.getElementById('aiChatInput');
        if (input) input.focus();
      });

      // Listener para botones de cierre (BS4 / BS5 / Vanilla fallback)
      aiModalEl.querySelectorAll('[data-bs-dismiss="modal"], [data-dismiss="modal"], .btn-ai-modal-close').forEach(function(btn) {
        btn.addEventListener('click', function() {
          window.cerrarChatIA();
        });
      });
    }

    // Inicializar Motor de Autocompletado Predictivo y Observador de Tema
    initTypeaheadEngine();
    initThemeObserver();
  });

  // ── Autocompletado Predictivo Inteligente (Typeahead Chips) ──
  let typeaheadDataCache = null;

  function initTypeaheadEngine() {
    const input = document.getElementById('aiChatInput');
    const container = document.getElementById('aiTypeaheadContainer');
    if (!input || !container) return;

    fetch('{{ route("ai.typeahead_data") }}', {
      headers: { 'X-Requested-With': 'XMLHttpRequest' }
    })
    .then(res => res.json())
    .then(data => {
      typeaheadDataCache = data;
    })
    .catch(() => {});

    input.addEventListener('input', function() {
      const q = this.value.trim().toLowerCase();
      if (!typeaheadDataCache || q.length < 2) {
        container.classList.add('d-none');
        container.innerHTML = '';
        return;
      }

      const matches = [];

      // Buscar médicos
      (typeaheadDataCache.medicos || []).forEach(m => {
        if (m.nombre.toLowerCase().includes(q)) {
          matches.push({
            tipo: 'Médico',
            texto: m.nombre,
            query: `Rendimiento de mayo de ${m.nombre}`,
            icon: 'bi-person-badge-fill text-info'
          });
        }
      });

      // Buscar patologías
      (typeaheadDataCache.patologias || []).forEach(p => {
        if (p.nombre.toLowerCase().includes(q)) {
          matches.push({
            tipo: 'CIE-10',
            texto: p.nombre,
            query: `Casos de ${p.nombre} por mes`,
            icon: 'bi-clipboard2-pulse-fill text-danger'
          });
        }
      });

      // Buscar consultas rápidas
      (typeaheadDataCache.consultas_rapidas || []).forEach(cr => {
        if (cr.toLowerCase().includes(q)) {
          matches.push({
            tipo: 'Reporte',
            texto: cr,
            query: cr,
            icon: 'bi-lightning-charge-fill text-warning'
          });
        }
      });

      if (matches.length === 0) {
        container.classList.add('d-none');
        container.innerHTML = '';
        return;
      }

      container.innerHTML = '';
      container.classList.remove('d-none');

      matches.slice(0, 5).forEach(item => {
        const chip = document.createElement('div');
        chip.className = 'ai-typeahead-chip';
        chip.innerHTML = `
          <i class="bi ${item.icon}"></i>
          <span>${escapeHtml(item.texto)}</span>
          <span class="ai-typeahead-badge">${escapeHtml(item.tipo)}</span>
        `;
        chip.onclick = function() {
          input.value = item.query;
          container.classList.add('d-none');
          window.handleAiSubmit();
        };
        container.appendChild(chip);
      });
    });

    document.addEventListener('click', function(e) {
      if (!e.target.closest('.ai-chat-footer')) {
        container.classList.add('d-none');
      }
    });
  }

  // ── Dictado por Voz Nativo (Web Speech API) ──
  let speechRecognizer = null;
  let isListeningVoice = false;

  window.toggleSpeechRecognition = function() {
    if (isListeningVoice) {
      window.stopSpeechRecognition();
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Tu navegador actual no tiene soporte para la Web Speech API nativa. Te recomendamos utilizar Google Chrome o Microsoft Edge.');
      return;
    }

    speechRecognizer = new SpeechRec();
    speechRecognizer.lang = 'es-HN';
    speechRecognizer.continuous = false;
    speechRecognizer.interimResults = true;

    const micBtn = document.getElementById('btnAiMic');
    const banner = document.getElementById('aiVoiceBanner');
    const input = document.getElementById('aiChatInput');

    speechRecognizer.onstart = function() {
      isListeningVoice = true;
      if (micBtn) micBtn.classList.add('listening');
      if (banner) banner.classList.remove('d-none');
    };

    speechRecognizer.onresult = function(event) {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        transcript += event.results[i][0].transcript;
      }
      if (transcript && input) {
        input.value = transcript;
      }
    };

    speechRecognizer.onerror = function(event) {
      console.warn('Error en reconocimiento de voz:', event.error);
      window.stopSpeechRecognition();
    };

    speechRecognizer.onend = function() {
      window.stopSpeechRecognition();
      if (input && input.value.trim().length > 2) {
        window.handleAiSubmit();
      }
    };

    speechRecognizer.start();
  };

  window.stopSpeechRecognition = function() {
    isListeningVoice = false;
    const micBtn = document.getElementById('btnAiMic');
    const banner = document.getElementById('aiVoiceBanner');
    if (micBtn) micBtn.classList.remove('listening');
    if (banner) banner.classList.add('d-none');
    if (speechRecognizer) {
      try { speechRecognizer.stop(); } catch(e) {}
    }
  };

  // ── Renderizador de Gráficos ApexCharts en Mensajes ──
  function renderAllApexCharts(container) {
    if (!window.ApexCharts) {
      return;
    }

    const wrappers = container.querySelectorAll('.ai-chart-canvas-wrapper[data-chart-config]');
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark' || document.body.classList.contains('dark-theme');

    wrappers.forEach(wrap => {
      if (wrap.getAttribute('data-chart-rendered') === 'true') return;
      try {
        const config = JSON.parse(wrap.getAttribute('data-chart-config'));
        let options = {};

        if (config.type === 'donut') {
          options = {
            chart: {
              type: 'donut',
              height: 220,
              fontFamily: 'inherit',
              background: 'transparent'
            },
            series: config.series || [],
            labels: config.labels || [],
            colors: config.colors || ['#10b981', '#ef4444'],
            theme: { mode: isDark ? 'dark' : 'light' },
            stroke: { show: false },
            legend: {
              position: 'bottom',
              labels: { colors: isDark ? '#cbd5e1' : '#475569' }
            },
            dataLabels: {
              enabled: true,
              formatter: function (val) {
                return Math.round(val) + "%";
              }
            }
          };
        } else {
          const isHorizontal = config.type === 'bar';
          options = {
            chart: {
              type: 'bar',
              height: 220,
              fontFamily: 'inherit',
              background: 'transparent',
              toolbar: { show: false }
            },
            plotOptions: {
              bar: {
                horizontal: isHorizontal,
                borderRadius: 5,
                columnWidth: '55%',
                dataLabels: { position: 'top' }
              }
            },
            series: config.series || [],
            xaxis: {
              categories: config.categories || [],
              labels: {
                style: {
                  colors: isDark ? '#94a3b8' : '#64748b',
                  fontSize: '11px'
                }
              }
            },
            yaxis: {
              labels: {
                style: {
                  colors: isDark ? '#e2e8f0' : '#1e293b',
                  fontSize: '11px'
                }
              }
            },
            grid: {
              borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'
            },
            colors: config.colors || ['#2563eb'],
            theme: { mode: isDark ? 'dark' : 'light' },
            dataLabels: {
              enabled: true,
              style: { colors: ['#ffffff'], fontSize: '11px' },
              offsetX: isHorizontal ? -6 : 0
            }
          };
        }

        wrap.innerHTML = '';
        const chart = new ApexCharts(wrap, options);
        chart.render();
        wrap.setAttribute('data-chart-rendered', 'true');
      } catch (err) {
        console.error('Error al renderizar ApexChart en AI:', err);
      }
    });
  }

  // ── Adaptador de Tema Oscuro/Claro para Gráficos en Tiempo Real ──
  function initThemeObserver() {
    const observer = new MutationObserver(() => {
      document.querySelectorAll('.ai-chart-canvas-wrapper').forEach(w => w.removeAttribute('data-chart-rendered'));
      document.querySelectorAll('.ai-message').forEach(m => renderAllApexCharts(m));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  }

  // ── Verificar conexión con IA Cloud ──
  function verificarEstadoIA() {
    fetch('{{ route("ai.status") }}', {
      headers: { 'X-Requested-With': 'XMLHttpRequest' }
    })
    .then(res => res.json())
    .then(data => {
      const badge = document.getElementById('aiStatusBadge');
      const text = document.getElementById('aiStatusText');
      const select = document.getElementById('aiModelSelect');

      if (data.online) {
        badge.className = 'ai-status-indicator ai-status-online';
        text.innerText = 'Gemini Cloud Activo';
        badge.title = 'Motor de IA en la Nube conectado (0% consumo local)';

        select.innerHTML = '';
        availableModels = data.models || [];
        const savedModel = localStorage.getItem('sing_ai_model');

        if (availableModels.length > 0) {
          const isValidSaved = availableModels.some(m => m.name === savedModel);
          const activeToSelect = isValidSaved ? savedModel : (data.currentModel || availableModels[0].name);

          availableModels.forEach((m) => {
            const opt = document.createElement('option');
            opt.value = m.name;
            opt.innerText = m.label || m.name;
            if (m.name === activeToSelect) {
              opt.selected = true;
            }
            select.appendChild(opt);
          });

          select.addEventListener('change', function() {
            localStorage.setItem('sing_ai_model', select.value);
          });
        } else {
          const opt = document.createElement('option');
          opt.value = data.currentModel || 'gemini-3.5-flash';
          opt.innerText = data.currentModel || 'Gemini 3.5 Flash';
          select.appendChild(opt);
        }
      } else {
        badge.className = 'ai-status-indicator ai-status-offline';
        badge.title = data.error || 'Configura Ollama o tu clave de Gemini API en .env';
        text.innerText = 'IA Desconectada';
        select.innerHTML = '<option value="">Configurar GEMINI_API_KEY o Ollama</option>';
      }
    })
    .catch(err => {
      const badge = document.getElementById('aiStatusBadge');
      const text = document.getElementById('aiStatusText');
      if (badge && text) {
        badge.className = 'ai-status-indicator ai-status-offline';
        text.innerText = 'IA Desconectada';
      }
    });
  }

  // ── Cargar Lista de Conversaciones ──
  function cargarHistorialConversaciones() {
    fetch('{{ route("ai.conversations") }}', {
      headers: { 'X-Requested-With': 'XMLHttpRequest' }
    })
    .then(res => res.json())
    .then(data => {
      const list = document.getElementById('aiConversationsList');
      if (!list) return;
      list.innerHTML = '';

      if (!data.conversations || data.conversations.length === 0) {
        list.innerHTML = '<div class="text-muted text-center py-3" style="font-size:0.75rem;">Sin conversaciones previas</div>';
        return;
      }

      data.conversations.forEach(c => {
        const item = document.createElement('div');
        item.className = 'ai-conversation-item' + (currentConversationId === c.id ? ' active' : '');
        item.id = 'ai-conv-' + c.id;
        item.onclick = (e) => {
          if (!e.target.closest('.btn-delete-conv')) {
            cargarConversacion(c.id);
          }
        };

        item.innerHTML = `
          <div class="d-flex align-items-center gap-2" style="overflow:hidden;">
            <i class="bi bi-chat-left-text" style="font-size:0.8rem;"></i>
            <span class="conv-title" title="${escapeHtml(c.title)}">${escapeHtml(c.title)}</span>
          </div>
          <button type="button" class="btn-delete-conv" title="Eliminar conversación" onclick="window.eliminarConversacion(${c.id}, event)">
            <i class="bi bi-trash3"></i>
          </button>
        `;
        list.appendChild(item);
      });
    })
    .catch(() => {});
  }

  // ── Iniciar Nuevo Chat ──
  function iniciarNuevoChat() {
    currentConversationId = null;
    const container = document.getElementById('aiMessagesContainer');
    container.innerHTML = `
      <div class="ai-empty-state" id="aiEmptyState">
        <div class="ai-empty-icon">
          <i class="bi bi-chat-heart-fill"></i>
        </div>
        <h5>¿En qué puedo ayudarte hoy?</h5>
        <p>Puedes hacerme preguntas sobre datos reales del sistema, médicos, consultas diarias o conceptos e índices estadísticos.</p>
        <div class="ai-suggestion-chips">
          <div class="ai-suggestion-chip" onclick="window.enviarSugerenciaIA('¿Cuántas atenciones médicas se han registrado este mes?')">
            <i class="bi bi-graph-up-arrow text-primary"></i>
            <span>¿Cuántas atenciones médicas se han registrado este mes?</span>
          </div>
          <div class="ai-suggestion-chip" onclick="window.enviarSugerenciaIA('¿Cuáles son los médicos activos y sus jornadas de atención?')">
            <i class="bi bi-person-badge text-info"></i>
            <span>¿Cuáles son los médicos activos y sus jornadas de atención?</span>
          </div>
          <div class="ai-suggestion-chip" onclick="window.enviarSugerenciaIA('¿Cuáles son los 5 diagnósticos CIE-10 más frecuentes?')">
            <i class="bi bi-clipboard2-pulse text-danger"></i>
            <span>¿Cuáles son los 5 diagnósticos CIE-10 más frecuentes?</span>
          </div>
          <div class="ai-suggestion-chip" onclick="window.enviarSugerenciaIA('¿Cómo se calcula la proporción de primeras consultas vs subsecuentes?')">
            <i class="bi bi-question-circle text-warning"></i>
            <span>¿Cómo se calcula la proporción de primeras consultas vs subsecuentes?</span>
          </div>
        </div>
      </div>
    `;

    document.querySelectorAll('.ai-conversation-item').forEach(el => el.classList.remove('active'));
    document.getElementById('aiChatInput').focus();
  }

  // ── Cargar Mensajes de una Conversación ──
  function cargarConversacion(id) {
    currentConversationId = id;
    document.querySelectorAll('.ai-conversation-item').forEach(el => el.classList.remove('active'));
    const activeItem = document.getElementById('ai-conv-' + id);
    if (activeItem) activeItem.classList.add('active');

    const container = document.getElementById('aiMessagesContainer');
    container.innerHTML = '<div class="text-center py-4 text-muted"><div class="spinner-border spinner-border-sm text-primary"></div> Cargando mensajes...</div>';

    fetch('{{ url("ai/conversations") }}/' + id, {
      headers: { 'X-Requested-With': 'XMLHttpRequest' }
    })
    .then(res => res.json())
    .then(data => {
      container.innerHTML = '';
      if (!data.messages || data.messages.length === 0) {
        iniciarNuevoChat();
        return;
      }

      data.messages.forEach(msg => {
        if (msg.role === 'user' || msg.role === 'assistant') {
          renderizarMensaje(msg.role, msg.content, msg.tool_results, msg.created_at);
        }
      });

      scrollAlFinal();
    })
    .catch(() => {
      container.innerHTML = '<div class="text-danger text-center py-4">Error al cargar la conversación.</div>';
    });
  }

  // ── Renderizar Mensaje en la UI ──
  function renderizarMensaje(role, content, toolsUsed = [], time = null, meta = {}) {
    const emptyState = document.getElementById('aiEmptyState');
    if (emptyState) emptyState.remove();

    const container = document.getElementById('aiMessagesContainer');
    const isUser = role === 'user';
    const now = time || (new Date()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const msgEl = document.createElement('div');
    msgEl.className = 'ai-message ' + (isUser ? 'user-message' : 'assistant-message');

    let metaBadgesHtml = '';
    if (!isUser) {
      let badges = [];
      if (meta && meta.boost_cache_hit) {
        badges.push('<span class="ai-boost-badge"><i class="bi bi-lightning-charge-fill"></i> Boost 0ms</span>');
      }
      if (meta && meta.agent) {
        const agentName = meta.agent.replace('agente_', '').replace('_', ' ');
        badges.push(`<span class="ai-agent-badge"><i class="bi bi-cpu-fill"></i> ${escapeHtml(agentName)}</span>`);
      }
      if (meta && meta.provider) {
        badges.push(`<span class="ai-provider-badge"><i class="bi bi-cloud-check-fill"></i> ${escapeHtml(meta.provider)}</span>`);
      }
      if (badges.length > 0) {
        metaBadgesHtml = `<div class="ai-meta-badges">${badges.join('')}</div>`;
      }
    }

    let toolsHtml = '';
    if (!isUser && toolsUsed && toolsUsed.length > 0) {
      toolsUsed.forEach(t => {
        const toolNameFormatted = t.tool ? t.tool.replace(/_/g, ' ') : 'Consulta en BD';
        toolsHtml += `
          <div class="ai-tool-badge">
            <i class="bi bi-database-check"></i>
            <span>${escapeHtml(toolNameFormatted)}</span>
          </div>
        `;
      });
    }

    const formattedContent = isUser ? escapeHtml(content) : parseMarkdown(content);

    msgEl.innerHTML = `
      <div class="ai-msg-avatar">
        <i class="bi ${isUser ? 'bi-person-fill' : 'bi-robot'}"></i>
      </div>
      <div class="ai-msg-body">
        ${metaBadgesHtml}
        ${toolsHtml}
        <div class="ai-msg-content">${formattedContent}</div>
        <div class="ai-msg-time">${now}</div>
      </div>
    `;

    container.appendChild(msgEl);
    if (!isUser) {
      setTimeout(() => renderAllApexCharts(msgEl), 60);
    }
    scrollAlFinal();
  }

  // ── Animación Fluida de Escritura Palabra por Palabra (Streaming Effect) ──
  function streamAssistantMessage(content, toolsUsed, meta) {
    const emptyState = document.getElementById('aiEmptyState');
    if (emptyState) emptyState.remove();

    const container = document.getElementById('aiMessagesContainer');
    const now = (new Date()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const msgEl = document.createElement('div');
    msgEl.className = 'ai-message assistant-message';

    let metaBadgesHtml = '';
    let badges = [];
    if (meta && meta.boost_cache_hit) {
      badges.push('<span class="ai-boost-badge"><i class="bi bi-lightning-charge-fill"></i> Boost 0ms</span>');
    }
    if (meta && meta.agent) {
      const agentName = meta.agent.replace('agente_', '').replace('_', ' ');
      badges.push(`<span class="ai-agent-badge"><i class="bi bi-cpu-fill"></i> ${escapeHtml(agentName)}</span>`);
    }
    if (meta && meta.provider) {
      badges.push(`<span class="ai-provider-badge"><i class="bi bi-cloud-check-fill"></i> ${escapeHtml(meta.provider)}</span>`);
    }
    if (badges.length > 0) {
      metaBadgesHtml = `<div class="ai-meta-badges">${badges.join('')}</div>`;
    }

    let toolsHtml = '';
    if (toolsUsed && toolsUsed.length > 0) {
      toolsUsed.forEach(t => {
        const toolNameFormatted = t.tool ? t.tool.replace(/_/g, ' ') : 'Consulta en BD';
        toolsHtml += `
          <div class="ai-tool-badge">
            <i class="bi bi-database-check"></i>
            <span>${escapeHtml(toolNameFormatted)}</span>
          </div>
        `;
      });
    }

    msgEl.innerHTML = `
      <div class="ai-msg-avatar">
        <i class="bi bi-robot"></i>
      </div>
      <div class="ai-msg-body">
        ${metaBadgesHtml}
        ${toolsHtml}
        <div class="ai-msg-content"></div>
        <div class="ai-msg-time">${now}</div>
      </div>
    `;

    container.appendChild(msgEl);
    scrollAlFinal();

    const contentBox = msgEl.querySelector('.ai-msg-content');

    // Si tiene tablas o gráficos, renderizar directo con entrada suave para no romper el layout
    if (content.includes('|') || content.includes('[APEX_CHART:') || content.includes('[QUICK_ACTIONS:')) {
      contentBox.innerHTML = parseMarkdown(content);
      setTimeout(() => renderAllApexCharts(msgEl), 80);
      scrollAlFinal();
      return;
    }

    // Efecto palabra por palabra (ChatGPT / Claude streaming feel)
    const words = content.split(' ');
    let currentWordIdx = 0;
    let accumulated = '';

    const streamTimer = setInterval(() => {
      if (currentWordIdx >= words.length) {
        clearInterval(streamTimer);
        contentBox.innerHTML = parseMarkdown(content);
        setTimeout(() => renderAllApexCharts(msgEl), 60);
        scrollAlFinal();
        return;
      }

      accumulated += (currentWordIdx === 0 ? '' : ' ') + words[currentWordIdx];
      contentBox.innerHTML = parseMarkdown(accumulated);
      currentWordIdx++;
      scrollAlFinal();
    }, 18);
  }

  // ── Loader de 'Pensando...' ──
  function mostrarLoader() {
    const container = document.getElementById('aiMessagesContainer');
    const loader = document.createElement('div');
    loader.id = 'aiTypingLoader';
    loader.className = 'ai-message assistant-message';
    loader.innerHTML = `
      <div class="ai-msg-avatar">
        <i class="bi bi-robot"></i>
      </div>
      <div class="ai-msg-body">
        <div class="ai-msg-content" style="padding: 6px 12px;">
          <div class="ai-typing-indicator">
            <span class="ai-typing-dot"></span>
            <span class="ai-typing-dot"></span>
            <span class="ai-typing-dot"></span>
            <span style="font-size:0.75rem; color:var(--text-muted); margin-left:6px;">Consultando sistema...</span>
          </div>
        </div>
      </div>
    `;
    container.appendChild(loader);
    scrollAlFinal();
  }

  function ocultarLoader() {
    const loader = document.getElementById('aiTypingLoader');
    if (loader) loader.remove();
  }

  function scrollAlFinal() {
    const container = document.getElementById('aiMessagesContainer');
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }

  // ── Selector de Versión de Motor (V1 Clásico vs V2 Enterprise) ──
  window.currentAiEngine = 'v2'; // Por defecto V2 Enterprise SDK

  window.setAiEngineVersion = function(version) {
    window.currentAiEngine = version;
    const btnV1 = document.getElementById('btnVersionV1');
    const btnV2 = document.getElementById('btnVersionV2');
    if (version === 'v2') {
      if (btnV1) btnV1.classList.remove('active');
      if (btnV2) btnV2.classList.add('active', 'v2-active');
    } else {
      if (btnV2) btnV2.classList.remove('active', 'v2-active');
      if (btnV1) btnV1.classList.add('active');
    }
  };

  // Inicializar estado visual del botón
  window.setAiEngineVersion('v2');

  // ── Enviar Mensaje a Backend ──
  window.handleAiSubmit = function(e) {
    if (e) e.preventDefault();
    if (isAiResponding) return;

    const input = document.getElementById('aiChatInput');
    const prompt = input.value.trim();
    if (!prompt) return;

    input.value = '';
    isAiResponding = true;
    document.getElementById('btnAiSend').disabled = true;

    // Mostrar mensaje del usuario de inmediato
    renderizarMensaje('user', prompt);
    mostrarLoader();

    const modelSelect = document.getElementById('aiModelSelect');
    const selectedModel = modelSelect ? modelSelect.value : null;

    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');

    const isV2 = window.currentAiEngine === 'v2';
    const targetEndpoint = isV2 ? '{{ route("ai.v2.chat") }}' : '{{ route("ai.ask") }}';
    const payload = isV2 
      ? { prompt: prompt, conversation_id: currentConversationId, preferred_provider: selectedModel }
      : { prompt: prompt, conversation_id: currentConversationId, model: selectedModel };

    // Circuit Breaker con AbortController: timeout de 15 segundos para evitar que la página se quede congelada
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 15000);

    fetch(targetEndpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': csrfToken,
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: JSON.stringify(payload)
    })
    .then(res => {
      clearTimeout(timeoutId);
      return res.json();
    })
    .then(data => {
      ocultarLoader();
      isAiResponding = false;
      document.getElementById('btnAiSend').disabled = false;

      if (data.success) {
        if (!currentConversationId && data.conversation_id) {
          currentConversationId = data.conversation_id;
          cargarHistorialConversaciones();
        }
        streamAssistantMessage(data.content, data.tools_used, data);
      } else {
        renderizarMensaje('assistant', '⚠️ ' + (data.error || 'Ocurrió un inconveniente al procesar tu solicitud.'));
      }
    })
    .catch(err => {
      clearTimeout(timeoutId);
      ocultarLoader();
      isAiResponding = false;
      document.getElementById('btnAiSend').disabled = false;

      const isTimeout = err.name === 'AbortError';
      const mensajeError = isTimeout
        ? '⏳ **El servicio de IA tardó en responder.** No te preocupes, no se ha perdido nada.'
        : '⚠️ **Inconveniente de conexión temporal con la IA.** Se ha restablecido el control de la página.';

      renderizarMensaje('assistant', `${mensajeError}\n\n[SUGGESTIONS: Reintentar: ${escapeHtml(prompt)} | Rendimiento médico de mayo | Casos de dengue y desglose clínico]`);
    });
  };

  // ── Global Helper para Sugerencias ──
  window.enviarSugerenciaIA = function(texto) {
    const input = document.getElementById('aiChatInput');
    if (input) {
      input.value = texto;
      window.handleAiSubmit();
    }
  };

  // ── Global Helper para Abrir Modal desde Navbar u otro lugar ──
  window.abrirChatIA = function(preguntaInicial = '') {
    const modalEl = document.getElementById('aiChatModal');
    if (modalEl) {
      if (typeof window.jQuery !== 'undefined' && typeof jQuery.fn.modal === 'function') {
        jQuery(modalEl).modal('show');
      } else if (window.bootstrap && typeof window.bootstrap.Modal === 'function') {
        const inst = window.bootstrap.Modal.getInstance ? window.bootstrap.Modal.getInstance(modalEl) : null;
        (inst || new window.bootstrap.Modal(modalEl)).show();
      } else {
        modalEl.classList.add('show');
        modalEl.style.display = 'block';
        modalEl.setAttribute('aria-modal', 'true');
        modalEl.removeAttribute('aria-hidden');
        document.body.classList.add('modal-open');
        if (!document.querySelector('.modal-backdrop.ai-backdrop')) {
          const backdrop = document.createElement('div');
          backdrop.className = 'modal-backdrop fade show ai-backdrop';
          backdrop.addEventListener('click', () => window.cerrarChatIA());
          document.body.appendChild(backdrop);
        }
      }
    }

    if (preguntaInicial && preguntaInicial.trim() !== '') {
      setTimeout(() => {
        const input = document.getElementById('aiChatInput');
        if (input) {
          input.value = preguntaInicial;
          window.handleAiSubmit();
        }
      }, 300);
    }
  };

  // ── Global Helper para Cerrar Modal ──
  window.cerrarChatIA = function() {
    const modalEl = document.getElementById('aiChatModal');
    if (modalEl) {
      if (typeof window.jQuery !== 'undefined' && typeof jQuery.fn.modal === 'function') {
        jQuery(modalEl).modal('hide');
      } else if (window.bootstrap && typeof window.bootstrap.Modal === 'function') {
        const inst = window.bootstrap.Modal.getInstance ? window.bootstrap.Modal.getInstance(modalEl) : null;
        if (inst) inst.hide();
      }
      modalEl.classList.remove('show');
      modalEl.style.display = 'none';
      modalEl.setAttribute('aria-hidden', 'true');
      modalEl.removeAttribute('aria-modal');
      document.body.classList.remove('modal-open');
      document.querySelectorAll('.modal-backdrop.ai-backdrop').forEach(b => b.remove());
    }
  };

  // ── Eliminar Conversación ──
  window.eliminarConversacion = function(id, event) {
    if (event) event.stopPropagation();
    
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    fetch('{{ url("ai/conversations") }}/' + id, {
      method: 'DELETE',
      headers: {
        'X-CSRF-TOKEN': csrfToken,
        'X-Requested-With': 'XMLHttpRequest'
      }
    })
    .then(res => res.json())
    .then(() => {
      if (currentConversationId === id) {
        iniciarNuevoChat();
      }
      cargarHistorialConversaciones();
    })
    .catch(err => {
      console.error('Error al eliminar conversación:', err);
    });
  };

  // ── Parsers Utilitarios (Markdown completo, Enlaces Interactivos & Tablas HTML) ──
  function escapeHtml(text) {
    if (!text) return '';
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return text.replace(/[&<>"']/g, m => map[m]);
  }

  function buildExcelCardHtml(url, filename, title) {
    let cleanUrl = (url || '').trim();
    if (cleanUrl.includes('/ai/export/excel')) {
      cleanUrl = cleanUrl.substring(cleanUrl.indexOf('/ai/export/excel'));
    }
    cleanUrl = cleanUrl.replace(/&amp;/g, '&');

    let cleanFilename = (filename || '').trim();
    if (!cleanFilename || cleanFilename.includes('/') || cleanFilename.includes('\\')) {
      cleanFilename = 'reporte_estadistico.xlsx';
    }
    if (!cleanFilename.endsWith('.xlsx') && !cleanFilename.endsWith('.xls')) {
      cleanFilename += '.xlsx';
    }

    let cleanTitle = (title || '').trim();
    if (!cleanTitle || cleanTitle === cleanFilename) {
      cleanTitle = 'Reporte de Datos Oficial';
    }
    cleanTitle = cleanTitle.replace(/^Descargar\s+/i, '').replace(/\s*\(Excel\)$/i, '');

    return `
      <div class="ai-download-card my-3 shadow-sm">
        <div class="ai-download-icon">
          <i class="bi bi-file-earmark-excel-fill"></i>
        </div>
        <div class="ai-download-info" style="flex:1; min-width:0;">
          <div class="ai-download-filename text-truncate" title="${escapeHtml(cleanTitle)}">
            ${escapeHtml(cleanTitle)}
          </div>
          <div class="ai-download-desc">
            <span class="badge bg-success-subtle text-success me-1" style="font-size:0.72rem; font-weight:600; padding: 2px 6px;">.XLSX</span>
            <span>${escapeHtml(cleanFilename)}</span> • Listo para descargar
          </div>
        </div>
        <a href="${escapeHtml(cleanUrl)}" class="btn-ai-download-action flex-shrink-0" target="_blank" download="${escapeHtml(cleanFilename)}">
          <i class="bi bi-cloud-arrow-down-fill"></i>
          <span>Descargar Excel</span>
        </a>
      </div>
    `;
  }

  function parseMarkdown(md) {
    if (!md) return '';
    
    // Normalizar saltos de línea
    let raw = md.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    // Procesar bloques de código primero
    const codeBlocks = [];
    raw = raw.replace(/```([\s\S]*?)```/g, function(match, code) {
      const id = '___CODE_BLOCK_' + codeBlocks.length + '___';
      codeBlocks.push('<pre><code>' + escapeHtml(code.trim()) + '</code></pre>');
      return id;
    });

    // Deshacer saltos de línea accidentales dentro de enlaces Markdown: [texto](url)
    raw = raw.replace(/\[([\s\S]*?)\]\s*\(\s*([\s\S]*?)\s*\)/g, function(match, text, url) {
      const cleanText = text.replace(/\n+/g, ' ').trim();
      const cleanUrl = url.replace(/\s+/g, '').trim();
      return `[${cleanText}](${cleanUrl})`;
    });

    // Extraer tarjetas de descarga Excel previas al procesamiento de líneas
    const excelCards = [];

    // 1. Extraer tags explícitos [EXCEL_DOWNLOAD|url|filename]
    raw = raw.replace(/\[EXCEL_DOWNLOAD[|:]([\s\S]*?)[|:]([^|\]]+\.xlsx?)\]/gi, function(match, url, filename) {
      const id = '___EXCEL_CARD_' + excelCards.length + '___';
      excelCards.push(buildExcelCardHtml(url, filename, filename));
      return '\n\n' + id + '\n\n';
    });

    // 2. Extraer enlaces Markdown a Excel: **[Texto]**(url) o [Texto](url) donde url contenga /ai/export/excel
    raw = raw.replace(/(?:\*\*|__)?\[(?:\*\*|__)?([\s\S]*?)(?:\*\*|__)?\](?:\*\*|__)?\s*\(\s*(https?:\/\/[^\s\)]*\/ai\/export\/excel[^\s\)]*|\/ai\/export\/excel[^\s\)]*)\s*\)(?:\*\*|__)?/gi, function(match, text, url) {
      const id = '___EXCEL_CARD_' + excelCards.length + '___';
      const cleanText = text.replace(/[*_#`]/g, '').trim();
      excelCards.push(buildExcelCardHtml(url, cleanText + '.xlsx', cleanText));
      return '\n\n' + id + '\n\n';
    });

    // 3. Extraer URLs sueltas http.../ai/export/excel?... en sus propias líneas
    raw = raw.replace(/(?:^|\n)\s*(https?:\/\/[^\s<]*\/ai\/export\/excel[^\s<]*|\/ai\/export\/excel\?[^\s<]+)\s*(?:$|\n)/gi, function(match, url) {
      const id = '___EXCEL_CARD_' + excelCards.length + '___';
      excelCards.push(buildExcelCardHtml(url, 'reporte_atenciones.xlsx', 'Descargar Reporte Excel'));
      return '\n\n' + id + '\n\n';
    });

    // 4. Extraer bloques de sugerencias interactivas: [SUGGESTIONS: opcion1 | opcion2 | ...]
    const suggestionBlocks = [];
    raw = raw.replace(/\[SUGGESTIONS:\s*([\s\S]*?)\]/gi, function(match, inner) {
      const id = '___SUGGESTIONS_BLOCK_' + suggestionBlocks.length + '___';
      const options = inner.split('|').map(s => s.trim()).filter(Boolean);
      if (options.length === 0) return '';
      let html = '<div class="ai-suggestion-chips my-2">';
      options.forEach(opt => {
        let icon = 'bi-arrow-right-circle text-primary';
        const optLower = opt.toLowerCase();
        if (optLower.includes('grave') || optLower.includes('alarma') || optLower.includes('urgente')) icon = 'bi-exclamation-triangle-fill text-danger';
        else if (optLower.includes('excel') || optLower.includes('descarg')) icon = 'bi-file-earmark-excel-fill text-success';
        else if (optLower.includes('médico') || optLower.includes('doctor')) icon = 'bi-person-badge-fill text-info';
        else if (optLower.includes('colonia') || optLower.includes('barrio')) icon = 'bi-geo-alt-fill text-warning';
        else if (optLower.includes('tabla') || optLower.includes('registro')) icon = 'bi-table text-primary';
        else if (optLower.includes('morbilidad') || optLower.includes('diagnóstic')) icon = 'bi-clipboard2-pulse-fill text-danger';

        const safeOpt = escapeHtml(opt).replace(/'/g, "\\'");
        html += `
          <div class="ai-suggestion-chip" onclick="window.enviarSugerenciaIA('${safeOpt}')">
            <i class="bi ${icon}"></i>
            <span>${escapeHtml(opt)}</span>
          </div>
        `;
      });
      html += '</div>';
      suggestionBlocks.push(html);
      return '\n\n' + id + '\n\n';
    });

    // 5. Extraer gráficos interactivos ApexCharts: [APEX_CHART: {...}]
    const chartBlocks = [];
    raw = raw.replace(/\[APEX_CHART:\s*(\{[\s\S]*?\})\]/gi, function(match, jsonStr) {
      const id = '___APEX_CHART_' + chartBlocks.length + '___';
      try {
        const config = JSON.parse(jsonStr);
        const chartId = config.id || ('chart_apex_' + Math.random().toString(36).substr(2, 9));
        const chartTitle = config.title || 'Visualización de Datos';
        const html = `
          <div class="ai-chart-card my-3 shadow-sm">
            <div class="ai-chart-header">
              <div class="ai-chart-title"><i class="bi bi-bar-chart-line-fill text-primary"></i> ${escapeHtml(chartTitle)}</div>
            </div>
            <div class="ai-chart-canvas-wrapper" id="${escapeHtml(chartId)}" data-chart-config="${escapeHtml(JSON.stringify(config))}"></div>
          </div>
        `;
        chartBlocks.push(html);
        return '\n\n' + id + '\n\n';
      } catch (e) {
        return '';
      }
    });

    // 6. Extraer botones de acciones rápidas directas: [QUICK_ACTIONS: [...]]
    const actionBlocks = [];
    raw = raw.replace(/\[QUICK_ACTIONS:\s*(\[[\s\S]*?\])\]/gi, function(match, jsonStr) {
      const id = '___QUICK_ACTIONS_' + actionBlocks.length + '___';
      try {
        const actions = JSON.parse(jsonStr);
        if (!Array.isArray(actions) || actions.length === 0) return '';
        let html = '<div class="ai-quick-actions-bar my-3">';
        actions.forEach(act => {
          html += `
            <a href="${escapeHtml(act.url)}" class="btn-ai-quick-action" target="${escapeHtml(act.target || '_blank')}">
              <i class="bi ${escapeHtml(act.icon || 'bi-link-45deg')}"></i>
              <span>${escapeHtml(act.label)}</span>
            </a>
          `;
        });
        html += '</div>';
        actionBlocks.push(html);
        return '\n\n' + id + '\n\n';
      } catch (e) {
        return '';
      }
    });

    const lines = raw.split('\n');
    const processed = [];
    let inTable = false;
    let tableRows = [];

    function flushTable() {
      if (tableRows.length === 0) return;
      let tblHtml = '<div class="ai-table-wrapper"><table class="ai-markdown-table">';
      
      let headerProcessed = false;
      tableRows.forEach((row) => {
        if (row.every(cell => /^[\s\-:|]+$/.test(cell))) {
          return;
        }

        if (!headerProcessed) {
          tblHtml += '<thead><tr>';
          row.forEach(cell => {
            tblHtml += '<th>' + parseInline(cell) + '</th>';
          });
          tblHtml += '</tr></thead><tbody>';
          headerProcessed = true;
        } else {
          tblHtml += '<tr>';
          row.forEach(cell => {
            tblHtml += '<td>' + parseInline(cell) + '</td>';
          });
          tblHtml += '</tr>';
        }
      });

      if (headerProcessed) {
        tblHtml += '</tbody>';
      }
      tblHtml += '</table></div>';
      processed.push(tblHtml);
      tableRows = [];
      inTable = false;
    }

    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];

      // Detectar si la línea es parte de una tabla markdown (empieza y/o contiene pipes |)
      const isTableRow = /^\|(.+)\|$/.test(line.trim());
      if (isTableRow) {
        inTable = true;
        const cells = line.trim().split('|').slice(1, -1).map(c => c.trim());
        tableRows.push(cells);
        continue;
      } else if (inTable) {
        flushTable();
      }

      const trimmed = line.trim();

      // Si es un placeholder de tarjeta de descarga Excel, bloque de sugerencias, gráfico o acciones rápidas
      if (/^___(?:EXCEL_CARD|SUGGESTIONS_BLOCK|APEX_CHART|QUICK_ACTIONS)_\d+___$/.test(trimmed)) {
        if (inTable) flushTable();
        processed.push(trimmed);
        continue;
      }

      // Líneas vacías
      if (!trimmed) {
        processed.push('');
        continue;
      }

      // Reglas horizontales
      if (/^---|\*\*\*|___$/.test(trimmed)) {
        processed.push('<hr class="ai-hr">');
        continue;
      }

      // Encabezados h3, h4, h5
      if (/^###\s+(.*)/.test(line)) {
        processed.push('<h6 class="ai-msg-header">' + parseInline(line.replace(/^###\s+/, '')) + '</h6>');
        continue;
      }
      if (/^##\s+(.*)/.test(line)) {
        processed.push('<h5 class="ai-msg-header">' + parseInline(line.replace(/^##\s+/, '')) + '</h5>');
        continue;
      }
      if (/^#\s+(.*)/.test(line)) {
        processed.push('<h5 class="ai-msg-header">' + parseInline(line.replace(/^#\s+/, '')) + '</h5>');
        continue;
      }
      if (/^####\s+(.*)/.test(line)) {
        processed.push('<div class="ai-msg-subheader">' + parseInline(line.replace(/^####\s+/, '')) + '</div>');
        continue;
      }

      // Blockquote
      if (/^>\s*(.*)/.test(line)) {
        processed.push('<blockquote class="ai-blockquote">' + parseInline(line.replace(/^>\s*/, '')) + '</blockquote>');
        continue;
      }

      // Listas con viñetas
      if (/^(\s*)[-*•]\s+(.*)/.test(line)) {
        const indentMatch = line.match(/^(\s*)/);
        const indentLevel = indentMatch ? Math.floor(indentMatch[1].length / 2) : 0;
        const isIndented = indentLevel > 0;
        const indentStyle = isIndented ? 'margin-left: ' + (indentLevel * 18) + 'px;' : '';
        const bulletColor = isIndented ? 'var(--color-info, #38bdf8)' : 'var(--color-primary, #4d7cfe)';
        processed.push('<div class="ai-list-item" style="display:flex; gap:8px; margin:4px 0; align-items:baseline; ' + indentStyle + '"><span style="color:' + bulletColor + '; font-size:1.1em; line-height:1;">•</span><span style="flex:1;">' + parseInline(line.replace(/^[-*•]\s+/, '')) + '</span></div>');
        continue;
      }

      // Listas numeradas
      if (/^\d+\.\s+(.*)/.test(line)) {
        const num = line.match(/^(\d+)\.\s+/)[1];
        processed.push('<div class="ai-list-item" style="display:flex; gap:8px; margin:4px 0; align-items:baseline;"><span style="color:var(--color-primary, #4d7cfe); font-weight:700; font-size:0.92em;">' + num + '.</span><span style="flex:1;">' + parseInline(line.replace(/^\d+\.\s+/, '')) + '</span></div>');
        continue;
      }

      // Línea de texto estándar
      processed.push('<p class="ai-msg-p" style="margin-bottom:6px;">' + parseInline(line) + '</p>');
    }

    if (inTable) {
      flushTable();
    }

    let finalHtml = processed.join('\n');

    // Restaurar tarjetas de Excel
    excelCards.forEach((cardHtml, idx) => {
      finalHtml = finalHtml.replace(new RegExp('___EXCEL_CARD_' + idx + '___', 'g'), cardHtml);
    });

    // Restaurar bloques de código
    codeBlocks.forEach((codeHtml, idx) => {
      finalHtml = finalHtml.replace(new RegExp('___CODE_BLOCK_' + idx + '___', 'g'), codeHtml);
    });

    // Restaurar bloques de sugerencias interactivas
    suggestionBlocks.forEach((chipsHtml, idx) => {
      finalHtml = finalHtml.replace(new RegExp('___SUGGESTIONS_BLOCK_' + idx + '___', 'g'), chipsHtml);
    });

    // Restaurar gráficos ApexCharts
    chartBlocks.forEach((chartHtml, idx) => {
      finalHtml = finalHtml.replace(new RegExp('___APEX_CHART_' + idx + '___', 'g'), chartHtml);
    });

    // Restaurar botones de acciones rápidas
    actionBlocks.forEach((actionHtml, idx) => {
      finalHtml = finalHtml.replace(new RegExp('___QUICK_ACTIONS_' + idx + '___', 'g'), actionHtml);
    });

    return finalHtml;
  }

  // Parsear formato en línea (enlaces, negrita, cursiva, código, escape)
  function parseInline(str) {
    if (!str) return '';
    let s = str;

    // Proteger placeholders especiales contra markdown
    const protectedPlaceholders = [];
    s = s.replace(/___(?:EXCEL_CARD|SUGGESTIONS_BLOCK|CODE_BLOCK|APEX_CHART|QUICK_ACTIONS)_\d+___/g, function(match) {
      const pid = '@@@SPECIALPH' + protectedPlaceholders.length + '@@@';
      protectedPlaceholders.push(match);
      return pid;
    });

    // Proteger códigos en línea `código`
    const inlineCodes = [];
    s = s.replace(/`([^`]+)`/g, function(match, code) {
      const id = '@@@INLINECODE' + inlineCodes.length + '@@@';
      inlineCodes.push('<code>' + escapeHtml(code) + '</code>');
      return id;
    });

    // Transformar enlaces Markdown: [texto](url), **[texto]**(url), [**texto**](url), **[texto](url)**
    s = s.replace(/(?:\*\*|__)?\[(?:\*\*|__)?([^\]]+?)(?:\*\*|__)?\](?:\*\*|__)?\s*\(\s*([^)\s]+)\s*\)(?:\*\*|__)?/g, function(match, text, url) {
      let targetUrl = url.trim();
      let cleanText = text.replace(/[*_`]/g, '').trim();
      if (targetUrl.includes('/ai/export/excel')) {
        targetUrl = targetUrl.substring(targetUrl.indexOf('/ai/export/excel'));
        return `<a href="${escapeHtml(targetUrl)}" class="btn btn-sm btn-success d-inline-flex align-items-center gap-2 my-1 px-3 py-1 shadow-sm text-white text-decoration-none" target="_blank" download style="border-radius:6px; font-weight:600;"><i class="bi bi-file-earmark-excel-fill"></i> <span>${escapeHtml(cleanText)}</span> <i class="bi bi-download ms-1"></i></a>`;
      }
      return `<a href="${escapeHtml(targetUrl)}" target="_blank" rel="noopener noreferrer" class="text-primary text-decoration-underline fw-bold" style="word-break:break-all;"><i class="bi bi-box-arrow-up-right me-1"></i>${escapeHtml(cleanText)}</a>`;
    });

    // Escapar texto restante
    s = escapeHtml(s);

    // Negritas: **texto**
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // Cursivas: *texto* o _texto_
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    s = s.replace(/\b_([^_]+)_\b/g, '<em>$1</em>');

    // URLs automáticas sueltas http://... o https://... (que no estén dentro de atributos HTML)
    s = s.replace(/(?<!href=")(?<!src=")(https?:\/\/[^\s<"]+)/g, function(match, url) {
      let targetUrl = url.replace(/&amp;/g, '&');
      if (targetUrl.includes('/ai/export/excel')) {
        targetUrl = targetUrl.substring(targetUrl.indexOf('/ai/export/excel'));
        return `<a href="${escapeHtml(targetUrl)}" class="btn btn-sm btn-success d-inline-flex align-items-center gap-1 my-1 px-2 py-1 shadow-sm text-white text-decoration-none" target="_blank" download><i class="bi bi-file-earmark-excel-fill"></i> Descargar Reporte Excel</a>`;
      }
      return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="text-primary text-decoration-underline" style="word-break:break-all;">${escapeHtml(url)}</a>`;
    });

    // Restaurar códigos en línea
    inlineCodes.forEach((codeHtml, idx) => {
      s = s.replace(new RegExp('@@@INLINECODE' + idx + '@@@', 'g'), codeHtml);
    });

    // Restaurar placeholders especiales protegidos
    protectedPlaceholders.forEach((ph, idx) => {
      s = s.replace(new RegExp('@@@SPECIALPH' + idx + '@@@', 'g'), ph);
    });

    return s;
  }

})();
</script>
