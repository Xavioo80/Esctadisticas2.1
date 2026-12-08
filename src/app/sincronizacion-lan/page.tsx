'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { showAlert } from '@/lib/swal';
import { RefreshCw, Wifi, WifiOff, Save, ArrowLeftRight, Server, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface LanSyncConfig {
  nodeId: 'PC-1' | 'PC-2';
  nodeName: string;
  autoIncrementOffset: number;
  localIp: string;
  peerUrl: string;
  secret: string;
  autoSyncEnabled: boolean;
  autoSyncMinutes: number;
  lastSyncAt: string | null;
}

export default function SincronizacionLanPage() {
  const [config, setConfig] = useState<LanSyncConfig>({
    nodeId: 'PC-1',
    nodeName: 'PC Principal',
    autoIncrementOffset: 1,
    localIp: '192.168.0.241',
    peerUrl: 'http://192.168.0.242:3000',
    secret: 'CIS-LAN-SYNC-2026',
    autoSyncEnabled: true,
    autoSyncMinutes: 5,
    lastSyncAt: null,
  });
  const [peerOnline, setPeerOnline] = useState(false);
  const [peerInfo, setPeerInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/lan-sync?action=status');
      const json = await res.json();
      if (json.success) {
        setConfig(json.config);
        setPeerOnline(Boolean(json.peerOnline));
        setPeerInfo(json.peerInfo || null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/lan-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_config', ...config }),
      });
      const json = await res.json();
      if (json.success) {
        showAlert('Configuración guardada en lan-sync.config.json');
        loadStatus();
      } else {
        showAlert(json.message || 'No se pudo guardar');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSyncNow = async (fullSync = false) => {
    setSyncing(true);
    setLastResult(null);
    try {
      const res = await fetch('/api/lan-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync_now', fullSync }),
      });
      const json = await res.json();
      setLastResult(json);
      if (json.success) {
        loadStatus();
      } else {
        showAlert(json.message || 'Error al sincronizar');
      }
    } catch {
      showAlert('Error de conexión con el servidor local');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <ArrowLeftRight className="text-blue-500" /> Sincronización LAN Bidireccional (Sin Internet)
          </h1>
          <p className="text-xs text-slate-400">
            Unifica automáticamente los datos entre PC-1 y PC-2 conectadas al mismo router (Wi-Fi o Ethernet)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadStatus}
            disabled={loading}
            className="px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5"
            style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Verificar Conexión
          </button>
          <button
            onClick={() => handleSyncNow(false)}
            disabled={syncing}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-60"
          >
            <ArrowLeftRight size={14} className={syncing ? 'animate-spin' : ''} />
            {syncing ? 'Sincronizando...' : 'Sincronizar Ahora'}
          </button>
          <button
            onClick={() => handleSyncNow(true)}
            disabled={syncing}
            className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
            title="Sincronizar todo el historial completo entre ambas PCs"
          >
            Sync Completa
          </button>
        </div>
      </div>

      {/* Estado de nodos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="p-4 rounded-xl border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-400">
              <Server size={20} />
            </div>
            <div>
              <div className="text-[10.5px] font-bold uppercase text-slate-400">Esta Computadora</div>
              <div className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                {config.nodeId} — {config.nodeName}
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                IP: {config.localIp} • IDs {config.nodeId === 'PC-1' ? 'Impares (1,3,5...)' : 'Pares (2,4,6...)'}
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            ACTIVA
          </span>
        </div>

        <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="p-4 rounded-xl border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-lg ${peerOnline ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
              {peerOnline ? <Wifi size={20} /> : <WifiOff size={20} />}
            </div>
            <div>
              <div className="text-[10.5px] font-bold uppercase text-slate-400">PC Compañera (Router LAN)</div>
              <div className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                {peerOnline && peerInfo ? `${peerInfo.nodeId} — ${peerInfo.nodeName}` : config.peerUrl}
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                Última sync: {config.lastSyncAt || 'Nunca'}
              </div>
            </div>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${peerOnline ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/15 text-amber-400 border-amber-500/30'}`}>
            {peerOnline ? 'CONECTADA' : 'OFFLINE'}
          </span>
        </div>
      </div>

      {lastResult && lastResult.success && (
        <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs space-y-1">
          <div className="font-extrabold text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 size={15} /> {lastResult.message}
          </div>
          <div className="text-slate-300 font-mono text-[11px]">
            Recibidos: {JSON.stringify(lastResult.pulled?.byTable || {})} | Enviados: {JSON.stringify(lastResult.pushed?.byTable || {})}
          </div>
        </div>
      )}

      {/* Formulario de configuración aparte (lan-sync.config.json) */}
      <form
        onSubmit={handleSave}
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="p-5 rounded-xl border space-y-4 text-xs"
      >
        <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--border-color)' }}>
          <ShieldCheck size={16} className="text-blue-400" />
          <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
            Configuración de Nodo (guardada en <code className="font-mono text-blue-400">lan-sync.config.json</code>)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Identificador de Esta PC</label>
            <select
              value={config.nodeId}
              onChange={(e) => setConfig({ ...config, nodeId: e.target.value as 'PC-1' | 'PC-2', autoIncrementOffset: e.target.value === 'PC-2' ? 2 : 1 })}
              style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              className="w-full px-3 py-2 rounded-lg border outline-none font-bold"
            >
              <option value="PC-1">PC-1 (IDs Impares: 1, 3, 5...)</option>
              <option value="PC-2">PC-2 (IDs Pares: 2, 4, 6...)</option>
            </select>
          </div>

          <div>
            <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Nombre Descriptivo</label>
            <input
              type="text"
              value={config.nodeName}
              onChange={(e) => setConfig({ ...config, nodeName: e.target.value })}
              style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              className="w-full px-3 py-2 rounded-lg border outline-none"
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">IP Fija de Esta PC</label>
            <input
              type="text"
              value={config.localIp}
              onChange={(e) => setConfig({ ...config, localIp: e.target.value })}
              placeholder="192.168.0.241"
              style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              className="w-full px-3 py-2 rounded-lg border outline-none font-mono"
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">URL de la Otra PC en el Router</label>
            <input
              type="text"
              value={config.peerUrl}
              onChange={(e) => setConfig({ ...config, peerUrl: e.target.value })}
              placeholder="http://192.168.0.242:3000"
              style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              className="w-full px-3 py-2 rounded-lg border outline-none font-mono"
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Clave Compartida (debe ser idéntica en ambas PCs)</label>
            <input
              type="text"
              value={config.secret}
              onChange={(e) => setConfig({ ...config, secret: e.target.value })}
              style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              className="w-full px-3 py-2 rounded-lg border outline-none font-mono"
            />
          </div>

          <div>
            <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Intervalo Automático (minutos)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={config.autoSyncMinutes}
              onChange={(e) => setConfig({ ...config, autoSyncMinutes: Number(e.target.value) || 5 })}
              style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              className="w-full px-3 py-2 rounded-lg border outline-none font-mono"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1.5"
          >
            <Save size={14} /> {saving ? 'Guardando...' : 'Guardar Configuración'}
          </button>
        </div>
      </form>
    </div>
  );
}
