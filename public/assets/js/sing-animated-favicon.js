/**
 * Sing Animated Favicon Engine
 * Estadísticas 1.7 / CIS San Miguel
 * 
 * Genera animaciones fluidas en tiempo real directamente en el favicon del navegador:
 * - Spinner de carga dinámico alrededor del icono en peticiones y navegación.
 * - Efecto de latido cardíaco (heartbeat / pulso médico) periódico.
 * - Indicador de alertas / badges de notificación.
 * - Cero impacto de rendimiento (pausa automática con Page Visibility API).
 */
(function(window, document) {
  'use strict';

  var SingFavicon = {
    canvas: null,
    ctx: null,
    iconImg: null,
    isLoaded: false,
    currentMode: 'loading', // 'loading' (spinner verde) | 'heartbeat' | 'radar' | 'idle'
    animFrameId: null,
    activeRequests: 0,
    badgeCount: 0,
    
    // Animation state
    angle: 0,
    pulseTime: 0,
    lastBeatTime: 0,
    size: 32, // Canvas size for retina crispness
    
    // Favicon DOM element reference
    linkEl: null,

    init: function() {
      if (typeof window === 'undefined' || typeof document === 'undefined') return;

      // Limpiar favicons estáticos para que Chrome/Edge use el dinámico exclusivamente
      var head = document.getElementsByTagName('head')[0];
      if (head) {
        var staticLinks = head.querySelectorAll("link[rel*='icon']");
        staticLinks.forEach(function(el) {
          if (el.id !== 'dynamic-sing-favicon') {
            try { el.parentNode.removeChild(el); } catch(e){}
          }
        });
      }

      // Crear canvas off-screen
      this.canvas = document.createElement('canvas');
      this.canvas.width = this.size;
      this.canvas.height = this.size;
      this.ctx = this.canvas.getContext('2d');

      // Cargar imagen base transparente
      this.iconImg = new Image();
      this.iconImg.crossOrigin = 'anonymous';
      var baseUrl = (window.location.origin || '') + '/img/favicon-32x32.png';
      this.iconImg.src = baseUrl;

      var self = this;
      this.iconImg.onload = function() {
        self.isLoaded = true;
        self.startAnimation();
      };

      // Fallback if image fails to load or slow
      this.iconImg.onerror = function() {
        self.isLoaded = false;
      };

      // Visibility API: pause when tab hidden to save 100% CPU
      document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
          self.stopAnimationLoop();
        } else {
          self.startAnimation();
        }
      });

      // Hook navigation & unload
      window.addEventListener('beforeunload', function() {
        self.startLoading();
      });

      // Hook global AJAX / Fetch
      this.setupNetworkHooks();
    },

    setupNetworkHooks: function() {
      var self = this;

      // Hook XMLHttpRequest
      if (window.XMLHttpRequest) {
        var origOpen = XMLHttpRequest.prototype.open;
        var origSend = XMLHttpRequest.prototype.send;

        XMLHttpRequest.prototype.open = function() {
          this._tracked = true;
          return origOpen.apply(this, arguments);
        };

        XMLHttpRequest.prototype.send = function() {
          if (this._tracked) {
            self.incrementRequest();
            var onEnd = function() {
              self.decrementRequest();
            };
            this.addEventListener('load', onEnd);
            this.addEventListener('error', onEnd);
            this.addEventListener('abort', onEnd);
          }
          return origSend.apply(this, arguments);
        };
      }

      // Hook Fetch
      if (window.fetch) {
        var origFetch = window.fetch;
        window.fetch = function() {
          self.incrementRequest();
          return origFetch.apply(this, arguments).then(
            function(response) {
              self.decrementRequest();
              return response;
            },
            function(error) {
              self.decrementRequest();
              throw error;
            }
          );
        };
      }
    },

    incrementRequest: function() {
      this.activeRequests++;
      if (this.currentMode !== 'loading') {
        this.setMode('loading');
      }
    },

    decrementRequest: function() {
      var self = this;
      setTimeout(function() {
        self.activeRequests = Math.max(0, self.activeRequests - 1);
        if (self.activeRequests === 0 && self.currentMode === 'loading') {
          self.setMode('heartbeat');
        }
      }, 200);
    },

    setMode: function(mode) {
      this.currentMode = mode;
      this.startAnimation();
    },

    startLoading: function() {
      this.setMode('loading');
    },

    stopLoading: function() {
      this.activeRequests = 0;
      this.setMode('heartbeat');
    },

    setBadge: function(count) {
      this.badgeCount = count || 0;
      this.render();
    },

    pulse: function() {
      this.lastBeatTime = performance.now();
      this.setMode('heartbeat');
    },

    startAnimation: function() {
      if (!this.isLoaded) return;
      if (this.animFrameId) return;

      var self = this;
      var lastTimestamp = performance.now();

      function step(now) {
        var delta = (now - lastTimestamp) / 1000;
        lastTimestamp = now;

        self.update(now, delta);
        self.render(now);

        self.animFrameId = requestAnimationFrame(step);
      }

      this.animFrameId = requestAnimationFrame(step);
    },

    stopAnimationLoop: function() {
      if (this.animFrameId) {
        cancelAnimationFrame(this.animFrameId);
        this.animFrameId = null;
      }
    },

    update: function(now, delta) {
      if (this.currentMode === 'loading') {
        // Continuous smooth rotation for spinner
        this.angle = (this.angle + delta * 6.5) % (Math.PI * 2);
      } else if (this.currentMode === 'radar') {
        this.angle = (this.angle + delta * 4.5) % (Math.PI * 2);
      }
    },

    render: function(now) {
      if (!this.ctx || !this.isLoaded) return;

      var ctx = this.ctx;
      var s = this.size;
      var center = s / 2;

      ctx.clearRect(0, 0, s, s);

      var scale = 1.0;

      // ── 1. MODOS DE ANIMACIÓN ──────────────────────────────────────────
      if (this.currentMode === 'loading') {
        // SPINNER VERDE PERIMETRAL ALREDEDOR DEL FAVICON (Estilo Circular Progress)
        scale = 0.70; // Espacio para el aro verde grueso

        var ringRadius = (s / 2) - 2.8;
        var ringWidth = 3.0;

        // 1. Pista de fondo verde suave / clara (igual al estilo Iconscout)
        ctx.beginPath();
        ctx.arc(center, center, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(34, 197, 94, 0.28)'; // Verde claro de fondo
        ctx.lineWidth = ringWidth;
        ctx.stroke();

        // 2. Arco activo giratorio verde esmeralda con extremos redondeados
        var arcLength = 1.45 * Math.PI; // ~72% de la circunferencia
        var startAngle = this.angle;
        var endAngle = this.angle + arcLength;

        ctx.beginPath();
        ctx.arc(center, center, ringRadius, startAngle, endAngle);
        ctx.strokeStyle = '#22c55e'; // Verde vivo institucional
        ctx.lineWidth = ringWidth;
        ctx.lineCap = 'round'; // Extremos redondeados
        ctx.stroke();

      } else if (this.currentMode === 'heartbeat') {
        // LATIDO CARDÍACO MÉDICO (Pulso doble realista cada ~3.2s)
        var cycle = (now % 3200); // 3200ms por ciclo
        scale = 0.90;

        // Primer latido (0ms a 140ms)
        if (cycle >= 0 && cycle < 140) {
          var p1 = Math.sin((cycle / 140) * Math.PI);
          scale += p1 * 0.14; // Escala hasta 1.04
        }
        // Segundo latido (200ms a 340ms)
        else if (cycle >= 200 && cycle < 340) {
          var p2 = Math.sin(((cycle - 200) / 140) * Math.PI);
          scale += p2 * 0.18; // Escala hasta 1.08 con pulso más pronunciado
        }

        // Halo de pulso sutil durante el segundo latido
        if (cycle >= 200 && cycle < 340) {
          var haloAlpha = (1 - ((cycle - 200) / 140)) * 0.45;
          ctx.beginPath();
          ctx.arc(center, center, (s / 2) - 2, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(77, 124, 254, ' + haloAlpha + ')';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

      } else if (this.currentMode === 'radar') {
        // RADAR / SCANNER MÉDICO
        scale = 0.82;
        ctx.beginPath();
        ctx.arc(center, center, (s / 2) - 3, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(34, 197, 94, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        var dotX = center + Math.cos(this.angle) * ((s / 2) - 3);
        var dotY = center + Math.sin(this.angle) * ((s / 2) - 3);
        ctx.beginPath();
        ctx.arc(dotX, dotY, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = '#22c55e';
        ctx.fill();
      } else {
        // IDLE
        scale = 0.92;
      }

      // ── 2. DIBUJAR ICONO TRANSPARENTE EN EL CENTRO ─────────────────────
      var iconSize = s * scale;
      var iconOffset = (s - iconSize) / 2;

      ctx.save();
      ctx.drawImage(this.iconImg, iconOffset, iconOffset, iconSize, iconSize);
      ctx.restore();

      // ── 3. BADGE DE NOTIFICACIÓN (SI HAY ALERTAS) ──────────────────────
      if (this.badgeCount > 0) {
        var bx = s - 5;
        var by = 5;
        var br = 4.5;

        // Círculo rojo con borde blanco
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = '#ef4444';
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        // Texto o punto
        if (this.badgeCount > 1) {
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 6px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(this.badgeCount > 9 ? '+' : this.badgeCount.toString(), bx, by + 0.5);
        }
      }

      // ── 4. ACTUALIZAR ENLACE DE FAVICON EN EL DOM ──────────────────────
      var dataUrl = this.canvas.toDataURL('image/png');
      var head = document.getElementsByTagName('head')[0];
      if (head) {
        var oldLink = document.getElementById('dynamic-sing-favicon');
        var newLink = document.createElement('link');
        newLink.id = 'dynamic-sing-favicon';
        newLink.type = 'image/png';
        newLink.rel = 'shortcut icon';
        newLink.href = dataUrl;

        if (oldLink && oldLink.parentNode) {
          head.replaceChild(newLink, oldLink);
        } else {
          head.appendChild(newLink);
        }
      }
    }
  };

  // Exponer a nivel global
  window.SingFavicon = SingFavicon;

  // Auto-iniciar cuando el DOM esté listo
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      SingFavicon.init();
    });
  } else {
    SingFavicon.init();
  }

})(window, document);
