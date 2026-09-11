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

          <!-- Indicador de Estado Ollama / Cloud -->
          <div id="aiStatusBadge" class="ai-status-indicator ai-status-offline" title="Verificando estado de Ollama...">
            <span class="ai-status-dot"></span>
            <span id="aiStatusText">Ollama</span>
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
          <div class="ai-chat-footer">
            <form id="aiChatForm" class="ai-input-form" onsubmit="window.handleAiSubmit(event)">
              <input type="text" 
                     id="aiChatInput" 
                     class="ai-chat-input" 
                     placeholder="Escribe tu consulta aquí... (ej. '¿cuántas atenciones tiene la Dra. Isis Rivas el 24 de julio?')" 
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
    verificarEstadoOllama();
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
    $('#aiChatModal').on('shown.bs.modal', function () {
      $('#aiChatInput').trigger('focus');
    });
  });

  // ── Verificar conexión con Ollama ──
  function verificarEstadoOllama() {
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
        
        let statusLabel = 'IA Lista';
        if (data.gemini_online && data.ollama_online) {
          statusLabel = 'Gemini & Ollama Activos';
        } else if (data.gemini_online) {
          statusLabel = 'Google Gemini Activo';
        } else if (data.ollama_online) {
          statusLabel = 'Ollama Local Activo';
        }
        
        text.innerText = statusLabel;
        badge.title = 'Motor de IA conectado y listo para razonar';

        select.innerHTML = '';
        availableModels = data.models || [];
        const savedModel = localStorage.getItem('sing_ai_model');

        if (availableModels.length > 0) {
          let selectedAny = false;
          availableModels.forEach((m, idx) => {
            const opt = document.createElement('option');
            opt.value = m.name;
            opt.innerText = m.label || (m.name + (m.size ? ` (${m.size})` : ''));
            
            if (savedModel && m.name === savedModel) {
              opt.selected = true;
              selectedAny = true;
            } else if (!savedModel && (m.name.includes('gemini') || m.name.includes('3.2') || (!selectedAny && idx === 0))) {
              opt.selected = true;
              selectedAny = true;
            }
            select.appendChild(opt);
          });

          select.addEventListener('change', function() {
            localStorage.setItem('sing_ai_model', select.value);
          });
        } else {
          const opt = document.createElement('option');
          opt.value = data.currentModel || 'gemini-2.0-flash';
          opt.innerText = data.currentModel || 'Gemini 2.0 Flash';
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
    scrollAlFinal();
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

    fetch(targetEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': csrfToken,
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
      ocultarLoader();
      isAiResponding = false;
      document.getElementById('btnAiSend').disabled = false;

      if (data.success) {
        if (!currentConversationId && data.conversation_id) {
          currentConversationId = data.conversation_id;
          cargarHistorialConversaciones();
        }
        renderizarMensaje('assistant', data.content, data.tools_used, null, data);
      } else {
        renderizarMensaje('assistant', '⚠️ ' + (data.error || 'Ocurrió un inconveniente al procesar tu solicitud.'));
      }
    })
    .catch(err => {
      ocultarLoader();
      isAiResponding = false;
      document.getElementById('btnAiSend').disabled = false;
      renderizarMensaje('assistant', '⚠️ Error de conexión con el servidor. Revisa el estado del servicio de IA.');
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
    $('#aiChatModal').modal('show');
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
      const rawLine = lines[i];
      let line = rawLine.trim();
      const isIndented = /^\s{2,}/.test(rawLine);

      // Si es un placeholder de tarjeta de descarga Excel
      if (/^___EXCEL_CARD_\d+___$/.test(line)) {
        if (inTable) flushTable();
        processed.push(line);
        continue;
      }

      // Detección de fila de tabla Markdown
      if (line.startsWith('|') && line.endsWith('|') && line.length > 2) {
        inTable = true;
        const cells = line.slice(1, -1).split('|').map(c => c.trim());
        tableRows.push(cells);
        continue;
      } else if (inTable) {
        flushTable();
      }

      // Líneas vacías
      if (!line) {
        processed.push('');
        continue;
      }

      // Headers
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

      // Blockquote
      if (/^>\s*(.*)/.test(line)) {
        processed.push('<div class="ai-blockquote">' + parseInline(line.replace(/^>\s*/, '')) + '</div>');
        continue;
      }

      // Listas con viñetas
      if (/^[-*•]\s+(.*)/.test(line)) {
        const indentStyle = isIndented ? 'margin-left: 18px;' : '';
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

    return finalHtml;
  }

  // Parsear formato en línea (enlaces, negrita, cursiva, código, escape)
  function parseInline(str) {
    if (!str) return '';
    let s = str;

    // Proteger códigos en línea `código`
    const inlineCodes = [];
    s = s.replace(/`([^`]+)`/g, function(match, code) {
      const id = '___INLINE_CODE_' + inlineCodes.length + '___';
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
    s = s.replace(/_([^_]+)_/g, '<em>$1</em>');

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
      s = s.replace(new RegExp('___INLINE_CODE_' + idx + '___', 'g'), codeHtml);
    });

    return s;
  }

})();
</script>
