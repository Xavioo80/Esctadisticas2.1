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
                <div class="ai-suggestion-chip" style="border: 1px solid rgba(16, 185, 129, 0.4); background: rgba(16, 185, 129, 0.08);" onclick="window.abrirModalReglasExcel()">
                  <i class="bi bi-file-earmark-spreadsheet-fill text-success"></i>
                  <span class="fw-bold">📊 Formato Condicional Estilo Excel (Mayor que, Entre, Top N...)</span>
                </div>
                <div class="ai-suggestion-chip" style="border: 1px solid rgba(139, 92, 246, 0.4); background: rgba(139, 92, 246, 0.08);" onclick="window.enviarSugerenciaIA('entrenar')">
                  <i class="bi bi-cpu-fill text-primary"></i>
                  <span class="fw-bold">🧪 Modo Entrenamiento Semántico ('entrenar')</span>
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
              <button type="button" class="btn-ai-mic me-1" id="btnAiExcelRules" onclick="window.abrirModalReglasExcel()" title="Reglas de Formato Condicional Estilo Excel (Mayor que, Entre, Top N...)">
                <i class="bi bi-file-earmark-spreadsheet-fill text-success"></i>
              </button>
              <button type="button" class="btn-ai-mic me-1" id="btnAiMic" onclick="window.toggleSpeechRecognition()" title="Dictar por voz (Web Speech API)">
                <i class="bi bi-mic-fill"></i>
              </button>
              <input type="text" 
                     id="aiChatInput" 
                     class="ai-chat-input" 
                     placeholder="Escribe o habla aquí... (ej. 'diagnósticos mayores a 500' o 'top 10 morbilidad')" 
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

<!-- Modal: Nueva Regla de Formato Condicional Estilo Excel -->
<div class="modal fade" id="aiExcelRulesModal" tabindex="-1" role="dialog" aria-labelledby="aiExcelRulesModalLabel" aria-hidden="true" style="z-index: 1060;">
  <div class="modal-dialog modal-dialog-centered" style="max-width: 620px;" role="document">
    <div class="modal-content" style="background: var(--bg-surface, #1e293b); color: var(--text-primary, #f8fafc); border: 1px solid var(--border-color, #334155); border-radius: 12px; box-shadow: 0 20px 40px rgba(0,0,0,0.45);">
      
      <!-- Header Estilo Excel -->
      <div class="modal-header d-flex align-items-center justify-content-between py-2 px-3" style="border-bottom: 1px solid var(--border-color, #334155); background: rgba(0,0,0,0.15);">
        <div class="d-flex align-items-center gap-2">
          <i class="bi bi-file-earmark-spreadsheet-fill text-success fs-5"></i>
          <h6 class="modal-title fw-bold mb-0" id="aiExcelRulesModalLabel" style="font-size: 0.95rem;">Nueva regla de formato (Estilo Excel)</h6>
        </div>
        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" data-dismiss="modal" aria-label="Cerrar" onclick="window.cerrarModalReglasExcel()"></button>
      </div>

      <div class="modal-body p-3">
        <!-- 1. Seleccionar un tipo de regla -->
        <label class="form-label fw-bold small text-muted mb-1 text-uppercase" style="letter-spacing: 0.5px;">Seleccionar un tipo de regla:</label>
        <div class="excel-rules-list mb-3" style="border: 1px solid var(--border-color, #334155); border-radius: 6px; background: rgba(0,0,0,0.2); overflow: hidden;">
          
          <div class="excel-rule-item active p-2 d-flex align-items-center gap-2" id="ruleType_celdas" onclick="window.seleccionarTipoReglaExcel('celdas')" style="cursor: pointer; border-bottom: 1px solid var(--border-color, rgba(255,255,255,0.06)); font-size: 0.85rem;">
            <i class="bi bi-arrow-right-short text-primary fs-5"></i>
            <span>Aplicar formato a las celdas según sus valores (Mayor que, Menor que, Entre, Igual a)</span>
          </div>

          <div class="excel-rule-item p-2 d-flex align-items-center gap-2" id="ruleType_rango" onclick="window.seleccionarTipoReglaExcel('rango')" style="cursor: pointer; border-bottom: 1px solid var(--border-color, rgba(255,255,255,0.06)); font-size: 0.85rem;">
            <i class="bi bi-arrow-right-short text-primary fs-5"></i>
            <span>Aplicar formato únicamente a los valores con rango inferior o superior (Top N / Bottom N)</span>
          </div>

          <div class="excel-rule-item p-2 d-flex align-items-center gap-2" id="ruleType_promedio" onclick="window.seleccionarTipoReglaExcel('promedio')" style="cursor: pointer; border-bottom: 1px solid var(--border-color, rgba(255,255,255,0.06)); font-size: 0.85rem;">
            <i class="bi bi-arrow-right-short text-primary fs-5"></i>
            <span>Aplicar formato únicamente a los valores que estén por encima o por debajo del promedio</span>
          </div>

          <div class="excel-rule-item p-2 d-flex align-items-center gap-2" id="ruleType_texto" onclick="window.seleccionarTipoReglaExcel('texto')" style="cursor: pointer; font-size: 0.85rem;">
            <i class="bi bi-arrow-right-short text-primary fs-5"></i>
            <span>Aplicar formato únicamente a las celdas que contengan texto específico</span>
          </div>

        </div>

        <!-- 2. Editar la descripción de la regla -->
        <label class="form-label fw-bold small text-muted mb-1 text-uppercase" style="letter-spacing: 0.5px;">Editar una descripción de regla:</label>
        
        <div class="p-3" style="border: 1px solid var(--border-color, #334155); border-radius: 6px; background: rgba(0,0,0,0.1);">
          
          <!-- Controles para Regla: Valor de Celdas -->
          <div id="ruleControls_celdas" class="rule-controls-section">
            <div class="row g-2 align-items-center mb-2">
              <div class="col-12 col-md-4">
                <label class="small text-muted mb-1">Campo evaluado:</label>
                <select id="excelFieldSelect" class="form-select form-select-sm" style="background: var(--input-bg, #0f172a); color: var(--text-primary, #fff); border-color: var(--border-color, #334155);" onchange="window.actualizarVistaPreviaExcel()">
                  <option value="total" selected>Total Casos</option>
                  <option value="casos nuevos">Casos Nuevos (N)</option>
                  <option value="subsiguientes">Subsiguientes (S)</option>
                  <option value="mujeres">Mujeres (Femenino)</option>
                  <option value="hombres">Hombres (Masculino)</option>
                </select>
              </div>

              <div class="col-12 col-md-4">
                <label class="small text-muted mb-1">Condición:</label>
                <select id="excelConditionSelect" class="form-select form-select-sm" style="background: var(--input-bg, #0f172a); color: var(--text-primary, #fff); border-color: var(--border-color, #334155);" onchange="window.cambiarCondicionExcel()">
                  <option value="mayor que" selected>mayor que</option>
                  <option value="menor que">menor que</option>
                  <option value="entre">entre</option>
                  <option value="igual a">igual a</option>
                </select>
              </div>

              <div class="col-12 col-md-4" id="colExcelVal1">
                <label class="small text-muted mb-1" id="lblExcelVal1">Valor:</label>
                <input type="number" id="excelVal1" class="form-control form-control-sm" placeholder="ej. 500" value="500" style="background: var(--input-bg, #0f172a); color: var(--text-primary, #fff); border-color: var(--border-color, #334155);" oninput="window.actualizarVistaPreviaExcel()">
              </div>

              <div class="col-12 col-md-4 d-none" id="colExcelVal2">
                <label class="small text-muted mb-1">Hasta Valor:</label>
                <input type="number" id="excelVal2" class="form-control form-control-sm" placeholder="ej. 2000" value="2000" style="background: var(--input-bg, #0f172a); color: var(--text-primary, #fff); border-color: var(--border-color, #334155);" oninput="window.actualizarVistaPreviaExcel()">
              </div>
            </div>
          </div>

          <!-- Controles para Regla: Rango Top / Bottom -->
          <div id="ruleControls_rango" class="rule-controls-section d-none">
            <div class="row g-2 align-items-center mb-2">
              <div class="col-12 col-md-6">
                <label class="small text-muted mb-1">Dirección de Rango:</label>
                <select id="excelTopBottomSelect" class="form-select form-select-sm" style="background: var(--input-bg, #0f172a); color: var(--text-primary, #fff); border-color: var(--border-color, #334155);" onchange="window.actualizarVistaPreviaExcel()">
                  <option value="primeros" selected>Primeros (Superiores / Más frecuentes)</option>
                  <option value="ultimos">Últimos (Inferiores / Menos frecuentes)</option>
                </select>
              </div>

              <div class="col-12 col-md-6">
                <label class="small text-muted mb-1">Cantidad de Elementos (N):</label>
                <input type="number" id="excelTopN" class="form-control form-control-sm" placeholder="ej. 10" value="10" min="1" max="100" style="background: var(--input-bg, #0f172a); color: var(--text-primary, #fff); border-color: var(--border-color, #334155);" oninput="window.actualizarVistaPreviaExcel()">
              </div>
            </div>
          </div>

          <!-- Controles para Regla: Promedio -->
          <div id="ruleControls_promedio" class="rule-controls-section d-none">
            <div class="row g-2 align-items-center mb-2">
              <div class="col-12">
                <label class="small text-muted mb-1">Criterio respecto al promedio:</label>
                <select id="excelAvgSelect" class="form-select form-select-sm" style="background: var(--input-bg, #0f172a); color: var(--text-primary, #fff); border-color: var(--border-color, #334155);" onchange="window.actualizarVistaPreviaExcel()">
                  <option value="por encima del promedio" selected>Por encima del promedio (≥ Media general de casos)</option>
                  <option value="por debajo del promedio">Por debajo del promedio (< Media general de casos)</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Controles para Regla: Texto -->
          <div id="ruleControls_texto" class="rule-controls-section d-none">
            <div class="row g-2 align-items-center mb-2">
              <div class="col-12">
                <label class="small text-muted mb-1">Texto que debe contener el diagnóstico:</label>
                <input type="text" id="excelTextFilter" class="form-control form-control-sm" placeholder="ej. infeccion, faringitis, respiratorio, cronica" style="background: var(--input-bg, #0f172a); color: var(--text-primary, #fff); border-color: var(--border-color, #334155);" oninput="window.actualizarVistaPreviaExcel()">
              </div>
            </div>
          </div>

          <!-- Opciones adicionales: Formato de presentación -->
          <div class="row g-2 mt-2 pt-2" style="border-top: 1px dashed var(--border-color, rgba(255,255,255,0.1));">
            <div class="col-12 col-md-6">
              <label class="small text-muted mb-1">Presentación del resultado:</label>
              <select id="excelOutputFormat" class="form-select form-select-sm" style="background: var(--input-bg, #0f172a); color: var(--text-primary, #fff); border-color: var(--border-color, #334155);" onchange="window.actualizarVistaPreviaExcel()">
                <option value="tabla" selected>📊 Tabla con Escalas Visuales y Badges</option>
                <option value="grafico">📈 Gráfico Estadístico Interactivo (ApexChart)</option>
                <option value="excel">📥 Descarga Directa en Formato Excel (.xlsx)</option>
              </select>
            </div>
            <div class="col-12 col-md-6">
              <label class="small text-muted mb-1">Período temporal (Opcional):</label>
              <select id="excelPeriodSelect" class="form-select form-select-sm" style="background: var(--input-bg, #0f172a); color: var(--text-primary, #fff); border-color: var(--border-color, #334155);" onchange="window.actualizarVistaPreviaExcel()">
                <option value="" selected>Año actual (2026)</option>
                <option value="en enero">Enero</option>
                <option value="en febrero">Febrero</option>
                <option value="en marzo">Marzo</option>
                <option value="en abril">Abril</option>
                <option value="en mayo">Mayo</option>
                <option value="en junio">Junio</option>
                <option value="en julio">Julio</option>
                <option value="en agosto">Agosto</option>
                <option value="en septiembre">Septiembre</option>
                <option value="en octubre">Octubre</option>
                <option value="en noviembre">Noviembre</option>
                <option value="en diciembre">Diciembre</option>
              </select>
            </div>
          </div>

          <!-- Vista Previa de la Consulta -->
          <div class="mt-3 p-2 rounded" style="background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.25);">
            <div class="small fw-bold text-success mb-1"><i class="bi bi-eye-fill me-1"></i> Vista previa de la consulta a ejecutar:</div>
            <div id="excelRulePromptPreview" class="small fst-italic text-white" style="font-family: monospace;">diagnosticos con total mayor que 500</div>
          </div>

        </div>

      </div>

      <div class="modal-footer d-flex justify-content-end gap-2 py-2 px-3" style="border-top: 1px solid var(--border-color, #334155);">
        <button type="button" class="btn btn-sm btn-secondary" onclick="window.cerrarModalReglasExcel()">Cancelar</button>
        <button type="button" class="btn btn-sm btn-success fw-bold px-3" onclick="window.aplicarReglaCondicionalExcel()">
          <i class="bi bi-check-lg me-1"></i> Aceptar / Aplicar Regla
        </button>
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

  // ── Renderizador y Lógica del Estudio de Entrenamiento Semántico (Select2 Universal) ──
  window.studioCatalogs = window.studioCatalogs || {};
  window.studioStates = window.studioStates || {};

  function buildTrainingStudioHtml(config, studioId) {
    const patologias = config.patologias || [];
    const medicos = config.medicos || [];
    const colonias = config.colonias || [];
    const meses = config.meses || [];
    const anos = config.anos || [2024, 2025, 2026, 2027];
    const semanas = config.semanas || Array.from({length: 52}, (_, i) => i + 1);
    const gruposEdad = config.grupos_edad || [];
    const condiciones = config.condiciones || [
      { key: 'N', label: 'Nuevos (N)' },
      { key: 'S', label: 'Subsiguientes (S)' }
    ];
    const sexos = config.sexos || [
      { key: 'M', label: 'Femenino / Mujeres (M)' },
      { key: 'H', label: 'Masculino / Hombres (H)' }
    ];

    // Registrar catálogos en memoria para este studioId
    window.studioCatalogs[studioId] = {
      patologia: patologias.map(p => ({ val: p.nombre, label: p.display || p.nombre, codigo: p.codigo || '' })),
      medico: medicos.map(m => ({ val: m.nombre, label: `${m.nombre} (${m.jornada || 'General'})` })),
      mes: meses.map(m => ({ val: m, label: m })),
      ano: anos.map(a => ({ val: a.toString(), label: a.toString() })),
      semana: semanas.map(s => ({ val: s.toString(), label: `Semana ${s}` })),
      colonia: colonias.map(c => ({ val: c.nombre, label: c.nombre })),
      grupo_edad: gruposEdad.map(g => ({ val: g.key, label: g.label })),
      condicion: condiciones.filter(c => c.key).map(c => ({ val: c.key, label: c.label })),
      sexo: sexos.filter(s => s.key).map(s => ({ val: s.key, label: s.label }))
    };

    // Estado inicial por defecto
    window.studioStates[studioId] = {
      patologia: [{ val: 'DIARREAS', label: 'Diarreas', codigo: '4' }],
      medico: [],
      mes: [{ val: 'FEBRERO', label: 'FEBRERO' }],
      ano: [{ val: '2026', label: '2026' }],
      semana: [],
      colonia: [],
      grupo_edad: [],
      condicion: [],
      sexo: [],
      desglose_por_edad: true,
      formato: 'informes_at1'
    };

    function renderFieldHtml(fieldKey, iconClass, label, placeholder) {
      return `
        <div class="ai-training-field" data-field="${fieldKey}">
          <label><i class="${iconClass}"></i> ${escapeHtml(label)}</label>
          <div class="ai-searchable-multiselect" id="ms-${escapeHtml(studioId)}-${fieldKey}">
            <div class="ai-ms-control" onclick="window.toggleMsDropdown(event, '${escapeHtml(studioId)}', '${fieldKey}')">
              <div class="ai-ms-tags-container" id="tags-${escapeHtml(studioId)}-${fieldKey}"></div>
              <input type="text" 
                     class="ai-ms-input" 
                     id="inp-${escapeHtml(studioId)}-${fieldKey}"
                     placeholder="${escapeHtml(placeholder)}" 
                     data-default-placeholder="${escapeHtml(placeholder)}"
                     oninput="window.filterMsOptions('${escapeHtml(studioId)}', '${fieldKey}', this.value)" 
                     onfocus="window.openMsDropdown('${escapeHtml(studioId)}', '${fieldKey}')" 
                     onclick="event.stopPropagation()" />
              <div class="ai-ms-actions-end">
                <button type="button" class="ai-ms-clear" id="clear-${escapeHtml(studioId)}-${fieldKey}" style="display:none;" onclick="window.clearAllMsField('${escapeHtml(studioId)}', '${fieldKey}', event)" title="Limpiar">
                  <i class="bi bi-x"></i>
                </button>
                <i class="bi bi-chevron-down ai-ms-arrow"></i>
              </div>
            </div>
            <div class="ai-ms-dropdown" id="dd-${escapeHtml(studioId)}-${fieldKey}" style="display:none;" onclick="event.stopPropagation()">
              <div class="ai-ms-options-list" id="list-${escapeHtml(studioId)}-${fieldKey}"></div>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="ai-training-card my-3 shadow" id="${escapeHtml(studioId)}">
        <div class="ai-training-header">
          <div class="ai-training-title">
            <i class="bi bi-cpu-fill text-primary" style="font-size:1.2rem;"></i>
            <span>Estudio de Entrenamiento Semántico</span>
          </div>
          <span class="ai-training-badge">IA Learning Studio</span>
        </div>
        <div class="ai-training-desc">
          Escribe o selecciona variables para entrenar consultas compuestas en tiempo real:
        </div>

        <div class="ai-training-grid">
          ${renderFieldHtml('patologia', 'bi bi-virus text-danger', 'Patología / Diagnóstico', 'Buscar diagnóstico...')}
          ${renderFieldHtml('medico', 'bi bi-person-badge text-info', 'Médico Tratante', 'Buscar médico...')}
          ${renderFieldHtml('mes', 'bi bi-calendar3 text-warning', 'Mes de Consulta', 'Seleccionar mes...')}
          ${renderFieldHtml('ano', 'bi bi-calendar-event text-secondary', 'Año', 'Año...')}
          ${renderFieldHtml('semana', 'bi bi-clock-history text-primary', 'Semana Epidemiológica', 'Semana...')}
          ${renderFieldHtml('colonia', 'bi bi-geo-alt-fill text-success', 'Colonia / Sector', 'Buscar colonia...')}
          ${renderFieldHtml('grupo_edad', 'bi bi-people text-success', 'Grupo de Edad', 'Grupo etario...')}
          ${renderFieldHtml('condicion', 'bi bi-shield-check text-warning', 'Condición Clínica', 'Condición...')}
          ${renderFieldHtml('sexo', 'bi bi-gender-ambiguous text-danger', 'Sexo', 'Mujeres / Hombres...')}

          <!-- Desglose por Edad -->
          <div class="ai-training-field">
            <label><i class="bi bi-bar-chart-steps text-info"></i> ¿Desglose por Rangos de Edad?</label>
            <select class="ai-training-select ts-desglose-edad" onchange="window.onSettingChange('${escapeHtml(studioId)}', 'desglose_por_edad', this.value === 'true')">
              <option value="false">No - Agrupado Normal</option>
              <option value="true" selected>Sí - Desglosar por Rangos Etarios</option>
            </select>
          </div>

          <!-- Formato de Salida -->
          <div class="ai-training-field">
            <label><i class="bi bi-file-earmark-spreadsheet text-success"></i> Formato de Salida</label>
            <select class="ai-training-select ts-formato" onchange="window.onSettingChange('${escapeHtml(studioId)}', 'formato', this.value)">
              <option value="informes_at1" selected>Registros Individuales (Desglose AT-1)</option>
              <option value="tabla">Tabla Resumen Agrupada</option>
              <option value="grafico">Gráfico Estadístico (ApexCharts)</option>
              <option value="excel">Exportación Directa a Excel (.xlsx)</option>
            </select>
          </div>
        </div>

        <div class="ai-training-prompt-section">
          <label class="d-flex align-items-center gap-1 mb-1 fw-bold" style="font-size:0.78rem; color:var(--text-secondary);">
            <i class="bi bi-chat-left-quote-fill text-primary"></i>
            <span>Frase / Pregunta de Entrenamiento (¿Cómo lo preguntaría el usuario?):</span>
          </label>
          <input type="text" 
                 class="ai-training-input ts-prompt-input" 
                 placeholder="Ej: diarreas y neumonias de la dra sosa y el dr varela en enero y febrero 2026 con rangos de edad" 
                 oninput="this.removeAttribute('data-auto-generated')" />
        </div>

        <div class="mb-2">
          <label class="d-flex align-items-center gap-1 mb-1 fw-bold" style="font-size:0.75rem; color:var(--text-muted);">
            <i class="bi bi-code-slash text-info"></i>
            <span>Previsualización de Consulta Semántica (JSON en Vivo):</span>
          </label>
          <pre class="ai-training-json-preview"><code class="ts-json-code">{\n  "cargando": "esperando seleccion..."\n}</code></pre>
        </div>

        <div class="ai-training-actions">
          <button type="button" class="btn-training-test" onclick="window.probarConsultaEntrenada('${escapeHtml(studioId)}')">
            <i class="bi bi-play-fill"></i> Probar Consulta en Vivo
          </button>
          <button type="button" class="btn-training-save" onclick="window.guardarEntrenamientoSemantico('${escapeHtml(studioId)}')">
            <i class="bi bi-floppy-fill"></i> Guardar y Entrenar IA
          </button>
        </div>
      </div>
    `;
  }

  function initAllTrainingStudios(container) {
    if (!container) return;
    const studios = container.querySelectorAll('.ai-training-card');
    studios.forEach(s => {
      if (s.id) {
        window.renderAllStudioFields(s.id);
        window.actualizarPreviewEntrenamiento(s.id);
      }
    });
  }

  window.renderAllStudioFields = function(studioId) {
    const state = window.studioStates[studioId];
    if (!state) return;
    const fields = ['patologia', 'medico', 'mes', 'ano', 'semana', 'colonia', 'grupo_edad', 'condicion', 'sexo'];
    fields.forEach(f => {
      window.renderMsTags(studioId, f);
    });
  };

  window.renderMsTags = function(studioId, fieldKey) {
    const state = window.studioStates[studioId];
    if (!state) return;
    const container = document.getElementById(`tags-${studioId}-${fieldKey}`);
    const inp = document.getElementById(`inp-${studioId}-${fieldKey}`);
    const clearBtn = document.getElementById(`clear-${studioId}-${fieldKey}`);
    if (!container) return;

    const items = state[fieldKey] || [];
    container.innerHTML = '';

    items.forEach(item => {
      const chip = document.createElement('span');
      chip.className = 'ai-chip-pill';
      chip.setAttribute('data-val', item.val);
      chip.innerHTML = `
        <span class="ai-chip-text" title="${escapeHtml(item.label || item.val)}">${escapeHtml(item.label || item.val)}</span>
        <button type="button" class="ai-chip-remove" onclick="window.removerMsChip('${escapeHtml(studioId)}', '${fieldKey}', '${escapeHtml(item.val)}', event)" aria-label="Eliminar">
          <i class="bi bi-x"></i>
        </button>
      `;
      container.appendChild(chip);
    });

    if (clearBtn) {
      clearBtn.style.display = items.length > 0 ? 'inline-flex' : 'none';
    }

    if (inp) {
      if (items.length > 0) {
        inp.placeholder = '';
        inp.style.minWidth = '20px';
      } else {
        inp.placeholder = inp.getAttribute('data-default-placeholder') || 'Buscar...';
        inp.style.minWidth = '50px';
      }
    }
  };

  window.clearAllMsField = function(studioId, fieldKey, event) {
    if (event) event.stopPropagation();
    const state = window.studioStates[studioId];
    if (!state) return;
    state[fieldKey] = [];
    window.renderMsTags(studioId, fieldKey);
    const inp = document.getElementById(`inp-${studioId}-${fieldKey}`);
    if (inp) {
      inp.value = '';
    }
    window.actualizarPreviewEntrenamiento(studioId);
  };

  window.openMsDropdown = function(studioId, fieldKey) {
    window.closeAllMsDropdowns();
    const ctrl = document.querySelector(`#ms-${studioId}-${fieldKey} .ai-ms-control`);
    const dd = document.getElementById(`dd-${studioId}-${fieldKey}`);
    if (ctrl) ctrl.classList.add('is-open');
    if (dd) {
      dd.style.display = 'block';
      const inp = document.getElementById(`inp-${studioId}-${fieldKey}`);
      window.renderMsDropdownList(studioId, fieldKey, inp ? inp.value : '');
    }
  };

  window.toggleMsDropdown = function(event, studioId, fieldKey) {
    event.stopPropagation();
    const dd = document.getElementById(`dd-${studioId}-${fieldKey}`);
    if (dd && dd.style.display !== 'none') {
      window.closeAllMsDropdowns();
    } else {
      window.openMsDropdown(studioId, fieldKey);
      const inp = document.getElementById(`inp-${studioId}-${fieldKey}`);
      if (inp) inp.focus();
    }
  };

  window.closeAllMsDropdowns = function() {
    document.querySelectorAll('.ai-ms-dropdown').forEach(d => d.style.display = 'none');
    document.querySelectorAll('.ai-ms-control').forEach(c => c.classList.remove('is-open'));
  };

  window.filterMsOptions = function(studioId, fieldKey, query) {
    window.openMsDropdown(studioId, fieldKey);
    window.renderMsDropdownList(studioId, fieldKey, query);
  };

  window.renderMsDropdownList = function(studioId, fieldKey, query) {
    const listEl = document.getElementById(`list-${studioId}-${fieldKey}`);
    if (!listEl) return;

    const catalogs = window.studioCatalogs[studioId] || {};
    const allOptions = catalogs[fieldKey] || [];
    const state = window.studioStates[studioId] || {};
    const selectedItems = state[fieldKey] || [];
    const selectedVals = selectedItems.map(i => i.val);

    const cleanQuery = (query || '').toLowerCase().trim();
    const filtered = allOptions.filter(opt => {
      if (!cleanQuery) return true;
      const haystack = `${opt.label || ''} ${opt.val || ''} ${opt.codigo || ''}`.toLowerCase();
      return haystack.includes(cleanQuery);
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="ai-ms-empty">No se encontraron opciones para "${escapeHtml(cleanQuery)}"</div>`;
      return;
    }

    let html = '';
    filtered.forEach(opt => {
      const isSel = selectedVals.includes(opt.val);
      const selClass = isSel ? 'is-selected' : '';
      const checkHtml = isSel ? '<i class="bi bi-check-lg ai-ms-option-check"></i>' : '';
      const safeLabel = escapeHtml(opt.label || opt.val);
      const safeVal = escapeHtml(opt.val);
      const safeCod = escapeHtml(opt.codigo || '');
      html += `
        <div class="ai-ms-option ${selClass}" onclick="window.toggleMsItem('${escapeHtml(studioId)}', '${fieldKey}', '${safeVal}', '${safeLabel}', '${safeCod}')">
          <span>${safeLabel}</span>
          ${checkHtml}
        </div>
      `;
    });

    listEl.innerHTML = html;
  };

  window.toggleMsItem = function(studioId, fieldKey, val, label, codigo) {
    const state = window.studioStates[studioId];
    if (!state) return;

    const existingIdx = (state[fieldKey] || []).findIndex(i => i.val === val);
    if (existingIdx >= 0) {
      state[fieldKey].splice(existingIdx, 1);
    } else {
      if (!state[fieldKey]) state[fieldKey] = [];
      state[fieldKey].push({ val: val, label: label || val, codigo: codigo || '' });
    }

    window.renderMsTags(studioId, fieldKey);
    const inp = document.getElementById(`inp-${studioId}-${fieldKey}`);
    if (inp) {
      inp.value = '';
      inp.focus();
      window.renderMsDropdownList(studioId, fieldKey, '');
    }
    window.actualizarPreviewEntrenamiento(studioId);
  };

  window.removerMsChip = function(studioId, fieldKey, val, event) {
    if (event) event.stopPropagation();
    const state = window.studioStates[studioId];
    if (!state || !state[fieldKey]) return;

    const idx = state[fieldKey].findIndex(i => i.val === val);
    if (idx >= 0) {
      state[fieldKey].splice(idx, 1);
      window.renderMsTags(studioId, fieldKey);
      window.actualizarPreviewEntrenamiento(studioId);
    }
  };

  window.onSettingChange = function(studioId, settingKey, val) {
    const state = window.studioStates[studioId];
    if (!state) return;
    state[settingKey] = val;
    window.actualizarPreviewEntrenamiento(studioId);
  };

  window.actualizarPreviewEntrenamiento = function(studioId) {
    const card = document.getElementById(studioId);
    if (!card) return;

    const state = window.studioStates[studioId];
    if (!state) return;

    const promptEl = card.querySelector('.ts-prompt-input');
    const jsonPreviewEl = card.querySelector('.ts-json-code');

    const patologias = (state.patologia || []).map(i => i.val);
    const codigosCie10 = (state.patologia || []).map(i => i.codigo).filter(Boolean);
    const medicos = (state.medico || []).map(i => i.val);
    const meses = (state.mes || []).map(i => i.val);
    const anos = (state.ano || []).map(i => parseInt(i.val)).filter(Boolean);
    const semanas = (state.semana || []).map(i => parseInt(i.val)).filter(Boolean);
    const colonias = (state.colonia || []).map(i => i.val);
    const gruposEdad = (state.grupo_edad || []).map(i => i.val);
    const condiciones = (state.condicion || []).map(i => i.val);
    const sexos = (state.sexo || []).map(i => i.val);

    const formato = state.formato || 'informes_at1';
    const desglosePorEdad = state.desglose_por_edad !== false;

    const sq = {
      intencion: formato === 'informes_at1' ? 'patologia_registros_individuales' : (semanas.length > 0 ? 'patologia_por_semana' : 'patologia_por_mes'),
      patologias: patologias.length > 0 ? patologias : null,
      patologia: patologias.length > 0 ? patologias[0] : null,
      codigos_cie10: codigosCie10.length > 0 ? codigosCie10 : null,
      codigo_cie10: codigosCie10.length > 0 ? codigosCie10[0] : null,
      medicos: medicos.length > 0 ? medicos : null,
      medico: medicos.length > 0 ? medicos[0] : null,
      meses: meses.length > 0 ? meses : null,
      mes: meses.length > 0 ? meses[0] : null,
      anos: anos.length > 0 ? anos : [2026],
      ano: anos.length > 0 ? anos[0] : 2026,
      semanas: semanas.length > 0 ? semanas : null,
      semana: semanas.length > 0 ? semanas[0] : null,
      colonias: colonias.length > 0 ? colonias : null,
      colonia: colonias.length > 0 ? colonias[0] : null,
      grupos_edad: gruposEdad.length > 0 ? gruposEdad : null,
      grupo_edad: gruposEdad.length > 0 ? gruposEdad[0] : null,
      desglose_por_edad: desglosePorEdad,
      condiciones: condiciones.length > 0 ? condiciones : null,
      condicion: condiciones.length > 0 ? condiciones[0] : null,
      sexos: sexos.length > 0 ? sexos : null,
      sexo: sexos.length > 0 ? sexos[0] : null,
      formato: formato
    };

    if (jsonPreviewEl) {
      jsonPreviewEl.textContent = JSON.stringify(sq, null, 2);
    }

    // Auto-generar sugerencia en el prompt si no tiene texto manual
    if (promptEl && (!promptEl.value || promptEl.getAttribute('data-auto-generated') === 'true')) {
      const parts = [];
      if (patologias.length > 0) parts.push(patologias.join(' y ').toLowerCase());
      if (medicos.length > 0) parts.push('del ' + medicos.join(' y '));
      if (colonias.length > 0) parts.push('en la colonia ' + colonias.join(' y '));
      if (semanas.length > 0) parts.push('semana ' + semanas.join(' y '));
      else if (meses.length > 0) parts.push('en ' + meses.join(' y ').toLowerCase());
      if (anos.length > 0) parts.push(anos.join(' y '));
      if (gruposEdad.length > 0) parts.push('en ' + gruposEdad.join(' y '));
      if (desglosePorEdad) parts.push('con rangos de edad');
      if (formato === 'informes_at1') parts.push('registros individuales');

      const suggestedPrompt = parts.join(' ');
      promptEl.value = suggestedPrompt;
      promptEl.setAttribute('data-auto-generated', 'true');
    }
  };

  // Cerrar dropdowns de multiselect al hacer clic afuera
  document.addEventListener('click', function(e) {
    if (!e.target.closest('.ai-searchable-multiselect')) {
      window.closeAllMsDropdowns();
    }
  });

  window.guardarEntrenamientoSemantico = function(studioId) {
    const card = document.getElementById(studioId);
    if (!card) return;

    const promptEl = card.querySelector('.ts-prompt-input');
    const jsonPreviewEl = card.querySelector('.ts-json-code');
    const btnSave = card.querySelector('.btn-training-save');

    const promptText = promptEl ? promptEl.value.trim() : '';
    if (!promptText) {
      alert('Por favor escribe o ajusta la frase/pregunta de entrenamiento.');
      if (promptEl) promptEl.focus();
      return;
    }

    let semanticQueryObj = {};
    try {
      semanticQueryObj = JSON.parse(jsonPreviewEl.textContent);
    } catch (e) {
      alert('Error al leer el JSON estructurado.');
      return;
    }

    if (btnSave) {
      btnSave.disabled = true;
      btnSave.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status"></span> Guardando...';
    }

    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');

    fetch('{{ route("ai.v2.training_save") }}', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': csrfToken,
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: JSON.stringify({
        prompt: promptText,
        semantic_query: semanticQueryObj
      })
    })
    .then(res => res.json())
    .then(data => {
      if (btnSave) {
        btnSave.disabled = false;
        btnSave.innerHTML = '<i class="bi bi-check-circle-fill"></i> ¡Regla Aprendida!';
        btnSave.classList.remove('btn-training-save');
        btnSave.classList.add('btn', 'btn-sm', 'btn-success');
      }
      alert('✅ ' + (data.message || 'Regla de entrenamiento semántico guardada con éxito en el modelo.'));
    })
    .catch(err => {
      console.error('Error al guardar regla:', err);
      if (btnSave) {
        btnSave.disabled = false;
        btnSave.innerHTML = '<i class="bi bi-floppy-fill"></i> Guardar y Entrenar IA';
      }
      alert('Error al conectar con el servidor para guardar la regla.');
    });
  };

  window.probarConsultaEntrenada = function(studioId) {
    const card = document.getElementById(studioId);
    if (!card) return;
    const promptEl = card.querySelector('.ts-prompt-input');
    const promptText = promptEl ? promptEl.value.trim() : '';
    if (!promptText) return;

    const chatInput = document.getElementById('aiChatInput');
    if (chatInput) {
      chatInput.value = promptText;
      const form = document.getElementById('aiChatForm');
      if (form) {
        form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      }
    }
  };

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
      setTimeout(() => {
        renderAllApexCharts(msgEl);
        initAllTrainingStudios(msgEl);
      }, 60);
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

    // Si tiene tablas, gráficos o estudio de entrenamiento, renderizar directo con entrada suave para no romper el layout
    if (content.includes('|') || content.includes('[APEX_CHART:') || content.includes('[QUICK_ACTIONS:') || content.includes('[TRAINING_STUDIO:')) {
      contentBox.innerHTML = parseMarkdown(content);
      setTimeout(() => {
        renderAllApexCharts(msgEl);
        initAllTrainingStudios(msgEl);
      }, 80);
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
        setTimeout(() => {
          renderAllApexCharts(msgEl);
          initAllTrainingStudios(msgEl);
        }, 60);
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

    // Circuit Breaker con AbortController: timeout de 60 segundos para permitir consultas analíticas profundas
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 60000);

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

  // ── Controlador de Modal de Formato Condicional Estilo Excel ──
  let selectedExcelRuleType = 'celdas';

  window.abrirModalReglasExcel = function() {
    const modalEl = document.getElementById('aiExcelRulesModal');
    if (modalEl) {
      if (typeof window.jQuery !== 'undefined' && typeof jQuery.fn.modal === 'function') {
        jQuery(modalEl).modal('show');
      } else if (window.bootstrap && typeof window.bootstrap.Modal === 'function') {
        const inst = window.bootstrap.Modal.getInstance ? window.bootstrap.Modal.getInstance(modalEl) : null;
        (inst || new window.bootstrap.Modal(modalEl, { backdrop: 'static' })).show();
      } else {
        modalEl.classList.add('show');
        modalEl.style.display = 'block';
        modalEl.setAttribute('aria-modal', 'true');
        modalEl.removeAttribute('aria-hidden');
      }
      window.actualizarVistaPreviaExcel();
    }
  };

  window.cerrarModalReglasExcel = function() {
    const modalEl = document.getElementById('aiExcelRulesModal');
    if (modalEl) {
      if (typeof window.jQuery !== 'undefined' && typeof jQuery.fn.modal === 'function') {
        jQuery(modalEl).modal('hide');
      } else if (window.bootstrap && typeof window.bootstrap.Modal === 'function') {
        const inst = window.bootstrap.Modal.getInstance ? window.bootstrap.Modal.getInstance(modalEl) : null;
        if (inst) inst.hide();
      } else {
        modalEl.classList.remove('show');
        modalEl.style.display = 'none';
        modalEl.setAttribute('aria-hidden', 'true');
      }
    }
  };

  window.seleccionarTipoReglaExcel = function(tipo) {
    selectedExcelRuleType = tipo;
    document.querySelectorAll('.excel-rule-item').forEach(el => el.classList.remove('active'));
    const activeItem = document.getElementById('ruleType_' + tipo);
    if (activeItem) activeItem.classList.add('active');

    document.querySelectorAll('.rule-controls-section').forEach(el => el.classList.add('d-none'));
    const activeSection = document.getElementById('ruleControls_' + tipo);
    if (activeSection) activeSection.classList.remove('d-none');

    window.actualizarVistaPreviaExcel();
  };

  window.cambiarCondicionExcel = function() {
    const cond = document.getElementById('excelConditionSelect')?.value || 'mayor que';
    const colVal2 = document.getElementById('colExcelVal2');
    const lblVal1 = document.getElementById('lblExcelVal1');
    if (cond === 'entre') {
      if (colVal2) colVal2.classList.remove('d-none');
      if (lblVal1) lblVal1.textContent = 'Desde Valor:';
    } else {
      if (colVal2) colVal2.classList.add('d-none');
      if (lblVal1) lblVal1.textContent = 'Valor:';
    }
    window.actualizarVistaPreviaExcel();
  };

  window.actualizarVistaPreviaExcel = function() {
    const previewEl = document.getElementById('excelRulePromptPreview');
    if (!previewEl) return;

    let prompt = '';
    const field = document.getElementById('excelFieldSelect')?.value || 'total';
    const format = document.getElementById('excelOutputFormat')?.value || 'tabla';
    const period = document.getElementById('excelPeriodSelect')?.value || '';

    if (selectedExcelRuleType === 'celdas') {
      const cond = document.getElementById('excelConditionSelect')?.value || 'mayor que';
      const v1 = document.getElementById('excelVal1')?.value || '500';
      const v2 = document.getElementById('excelVal2')?.value || '2000';
      if (cond === 'entre') {
        prompt = `diagnosticos con ${field} entre ${v1} y ${v2} casos`;
      } else {
        prompt = `diagnosticos con ${field} ${cond} ${v1} casos`;
      }
    } else if (selectedExcelRuleType === 'rango') {
      const dir = document.getElementById('excelTopBottomSelect')?.value || 'primeros';
      const n = document.getElementById('excelTopN')?.value || '10';
      if (dir === 'primeros') {
        prompt = `primeros ${n} causas de morbilidad mas frecuentes`;
      } else {
        prompt = `${n} diagnosticos menos frecuentes`;
      }
    } else if (selectedExcelRuleType === 'promedio') {
      const avgCrit = document.getElementById('excelAvgSelect')?.value || 'por encima del promedio';
      prompt = `diagnosticos ${avgCrit}`;
    } else if (selectedExcelRuleType === 'texto') {
      const txt = document.getElementById('excelTextFilter')?.value || 'infeccion';
      prompt = `diagnosticos que contengan '${txt}'`;
    }

    if (period) {
      prompt += ` ${period}`;
    }

    if (format === 'grafico') {
      prompt += ` en grafico`;
    } else if (format === 'excel') {
      prompt += ` en excel`;
    }

    previewEl.textContent = prompt;
  };

  window.aplicarReglaCondicionalExcel = function() {
    window.actualizarVistaPreviaExcel();
    const prompt = document.getElementById('excelRulePromptPreview')?.textContent;
    window.cerrarModalReglasExcel();
    if (prompt && window.enviarSugerenciaIA) {
      window.enviarSugerenciaIA(prompt);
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

    // 1. Extraer tags JSON [EXCEL_CARD: {...}]
    while (raw.includes('[EXCEL_CARD:')) {
      const startIdx = raw.indexOf('[EXCEL_CARD:');
      const jsonStart = raw.indexOf('{', startIdx);
      if (jsonStart === -1) break;
      let braceCount = 0, jsonEnd = -1, inString = false, escape = false;
      for (let i = jsonStart; i < raw.length; i++) {
        const char = raw[i];
        if (escape) { escape = false; continue; }
        if (char === '\\') { escape = true; continue; }
        if (char === '"') { inString = !inString; continue; }
        if (!inString) {
          if (char === '{') braceCount++;
          else if (char === '}') {
            braceCount--;
            if (braceCount === 0) { jsonEnd = i + 1; break; }
          }
        }
      }
      if (jsonEnd === -1) break;
      const tagEnd = raw.indexOf(']', jsonEnd);
      if (tagEnd === -1) break;
      const jsonStr = raw.substring(jsonStart, jsonEnd);
      const fullTag = raw.substring(startIdx, tagEnd + 1);
      try {
        const cardData = JSON.parse(jsonStr);
        let url = cardData.url || '';
        if (!url && cardData.params) {
          const params = new URLSearchParams();
          params.set('type', 'hora_medico');
          if (cardData.params.ano) params.set('ano', cardData.params.ano);
          if (cardData.params.mes) params.set('mes', cardData.params.mes);
          if (cardData.params.medico) params.set('medico', cardData.params.medico);
          url = '/ai/export/excel?' + params.toString();
        }
        const id = '___EXCEL_CARD_' + excelCards.length + '___';
        excelCards.push(buildExcelCardHtml(url, cardData.filename || 'reporte.xlsx', cardData.title || 'Reporte de Rendimiento'));
        raw = raw.replace(fullTag, '\n\n' + id + '\n\n');
      } catch(e) {
        raw = raw.replace(fullTag, '');
      }
    }

    // 2. Extraer tags explícitos [EXCEL_DOWNLOAD|url|filename]
    raw = raw.replace(/\[EXCEL_DOWNLOAD[|:]([\s\S]*?)[|:]([^|\]]+\.xlsx?)\]/gi, function(match, url, filename) {
      const id = '___EXCEL_CARD_' + excelCards.length + '___';
      excelCards.push(buildExcelCardHtml(url, filename, filename));
      return '\n\n' + id + '\n\n';
    });

    // 3. Extraer enlaces Markdown a Excel: **[Texto]**(url) o [Texto](url) donde url contenga /ai/export/excel
    raw = raw.replace(/(?:\*\*|__)?\[(?:\*\*|__)?([\s\S]*?)(?:\*\*|__)?\](?:\*\*|__)?\s*\(\s*(https?:\/\/[^\s\)]*\/ai\/export\/excel[^\s\)]*|\/ai\/export\/excel[^\s\)]*)\s*\)(?:\*\*|__)?/gi, function(match, text, url) {
      const id = '___EXCEL_CARD_' + excelCards.length + '___';
      const cleanText = text.replace(/[*_#`]/g, '').trim();
      excelCards.push(buildExcelCardHtml(url, cleanText + '.xlsx', cleanText));
      return '\n\n' + id + '\n\n';
    });

    // 4. Extraer URLs sueltas http.../ai/export/excel?... en sus propias líneas
    raw = raw.replace(/(?:^|\n)\s*(https?:\/\/[^\s<]*\/ai\/export\/excel[^\s<]*|\/ai\/export\/excel\?[^\s<]+)\s*(?:$|\n)/gi, function(match, url) {
      const id = '___EXCEL_CARD_' + excelCards.length + '___';
      excelCards.push(buildExcelCardHtml(url, 'reporte_atenciones.xlsx', 'Descargar Reporte Excel'));
      return '\n\n' + id + '\n\n';
    });

    // 5. Extraer bloques de sugerencias interactivas: [SUGGESTIONS: opcion1 | opcion2 | ...]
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

    // 6. Extraer gráficos interactivos ApexCharts: [APEX_CHART: {...}] con parser balanceado
    const chartBlocks = [];
    while (raw.includes('[APEX_CHART:')) {
      const startIdx = raw.indexOf('[APEX_CHART:');
      const jsonStart = raw.indexOf('{', startIdx);
      if (jsonStart === -1) break;
      let braceCount = 0, jsonEnd = -1, inString = false, escape = false;
      for (let i = jsonStart; i < raw.length; i++) {
        const char = raw[i];
        if (escape) { escape = false; continue; }
        if (char === '\\') { escape = true; continue; }
        if (char === '"') { inString = !inString; continue; }
        if (!inString) {
          if (char === '{') braceCount++;
          else if (char === '}') {
            braceCount--;
            if (braceCount === 0) { jsonEnd = i + 1; break; }
          }
        }
      }
      if (jsonEnd === -1) break;
      const tagEnd = raw.indexOf(']', jsonEnd);
      if (tagEnd === -1) break;
      const jsonStr = raw.substring(jsonStart, jsonEnd);
      const fullTag = raw.substring(startIdx, tagEnd + 1);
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
        raw = raw.replace(fullTag, '\n\n' + id + '\n\n');
      } catch (e) {
        console.error('Error parsing APEX_CHART:', e);
        raw = raw.replace(fullTag, '');
      }
    }

    // 7. Extraer botones de acciones rápidas directas: [QUICK_ACTIONS: [...]] con parser balanceado
    const actionBlocks = [];
    while (raw.includes('[QUICK_ACTIONS:')) {
      const startIdx = raw.indexOf('[QUICK_ACTIONS:');
      const jsonStart = raw.indexOf('[', startIdx + 14);
      if (jsonStart === -1) break;
      let bracketCount = 0, jsonEnd = -1, inString = false, escape = false;
      for (let i = jsonStart; i < raw.length; i++) {
        const char = raw[i];
        if (escape) { escape = false; continue; }
        if (char === '\\') { escape = true; continue; }
        if (char === '"') { inString = !inString; continue; }
        if (!inString) {
          if (char === '[') bracketCount++;
          else if (char === ']') {
            bracketCount--;
            if (bracketCount === 0) { jsonEnd = i + 1; break; }
          }
        }
      }
      if (jsonEnd === -1) break;
      const tagEnd = raw.indexOf(']', jsonEnd);
      if (tagEnd === -1) break;
      const jsonStr = raw.substring(jsonStart, jsonEnd);
      const fullTag = raw.substring(startIdx, tagEnd + 1);
      const id = '___QUICK_ACTIONS_' + actionBlocks.length + '___';
      try {
        const actions = JSON.parse(jsonStr);
        if (!Array.isArray(actions) || actions.length === 0) {
          raw = raw.replace(fullTag, '');
          continue;
        }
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
        raw = raw.replace(fullTag, '\n\n' + id + '\n\n');
      } catch (e) {
        console.error('Error parsing QUICK_ACTIONS:', e);
        raw = raw.replace(fullTag, '');
      }
    }

    // 8. Extraer Estudio de Entrenamiento Semántico: [TRAINING_STUDIO: {...}] con parser balanceado
    const studioBlocks = [];
    while (raw.includes('[TRAINING_STUDIO:')) {
      const startIdx = raw.indexOf('[TRAINING_STUDIO:');
      const jsonStart = raw.indexOf('{', startIdx);
      if (jsonStart === -1) break;
      let braceCount = 0, jsonEnd = -1, inString = false, escape = false;
      for (let i = jsonStart; i < raw.length; i++) {
        const char = raw[i];
        if (escape) { escape = false; continue; }
        if (char === '\\') { escape = true; continue; }
        if (char === '"') { inString = !inString; continue; }
        if (!inString) {
          if (char === '{') braceCount++;
          else if (char === '}') {
            braceCount--;
            if (braceCount === 0) { jsonEnd = i + 1; break; }
          }
        }
      }
      if (jsonEnd === -1) break;
      const tagEnd = raw.indexOf(']', jsonEnd);
      if (tagEnd === -1) break;
      const jsonStr = raw.substring(jsonStart, jsonEnd);
      const fullTag = raw.substring(startIdx, tagEnd + 1);
      const id = '___TRAINING_STUDIO_' + studioBlocks.length + '___';
      try {
        const config = JSON.parse(jsonStr);
        const studioId = 'studio_ts_' + Math.random().toString(36).substr(2, 9);
        const html = buildTrainingStudioHtml(config, studioId);
        studioBlocks.push(html);
        raw = raw.replace(fullTag, '\n\n' + id + '\n\n');
      } catch (e) {
        console.error('Error parsing TRAINING_STUDIO:', e);
        raw = raw.replace(fullTag, '');
      }
    }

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
      if (/^___(?:EXCEL_CARD|SUGGESTIONS_BLOCK|APEX_CHART|QUICK_ACTIONS|TRAINING_STUDIO)_\d+___$/.test(trimmed)) {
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

    // Restaurar Estudio de Entrenamiento Semántico
    studioBlocks.forEach((studioHtml, idx) => {
      finalHtml = finalHtml.replace(new RegExp('___TRAINING_STUDIO_' + idx + '___', 'g'), studioHtml);
    });

    return finalHtml;
  }

  // Parsear formato en línea (enlaces, negrita, cursiva, código, escape)
  function parseInline(str) {
    if (!str) return '';
    let s = str;

    // Proteger placeholders especiales contra markdown
    const protectedPlaceholders = [];
    s = s.replace(/___(?:EXCEL_CARD|SUGGESTIONS_BLOCK|CODE_BLOCK|APEX_CHART|QUICK_ACTIONS|TRAINING_STUDIO)_\d+___/g, function(match) {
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
