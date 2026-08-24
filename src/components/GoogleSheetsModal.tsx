import React, { useState } from 'react';
import { FileSpreadsheet, Copy, Check, ExternalLink, HelpCircle, Save, Sparkles, X, Send } from 'lucide-react';
import { APPS_SCRIPT_TEMPLATE, sendGameRecordToGSheet } from '../utils/googleSheets';

interface GoogleSheetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  webAppUrl: string;
  setWebAppUrl: (url: string) => void;
  playerName: string;
  setPlayerName: (name: string) => void;
  autoSync: boolean;
  setAutoSync: (val: boolean) => void;
  onShowToast: (msg: string) => void;
}

export const GoogleSheetsModal: React.FC<GoogleSheetsModalProps> = ({
  isOpen,
  onClose,
  webAppUrl,
  setWebAppUrl,
  playerName,
  setPlayerName,
  autoSync,
  setAutoSync,
  onShowToast
}) => {
  const [activeTab, setActiveTab] = useState<'config' | 'code' | 'guide'>('config');
  const [copied, setCopied] = useState<boolean>(false);
  const [isTesting, setIsTesting] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(APPS_SCRIPT_TEMPLATE);
    setCopied(true);
    onShowToast('Kode Apps Script berhasil disalin!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTestConnection = async () => {
    if (!webAppUrl.trim()) {
      onShowToast('Masukkan URL Apps Script terlebih dahulu!');
      return;
    }

    setIsTesting(true);
    const res = await sendGameRecordToGSheet(webAppUrl, {
      playerName: playerName || 'Player Test',
      character: 'Canary Yellow (Test)',
      score: 99,
      distance: 350,
      difficulty: 'medium',
      monstersDefeated: 5
    });

    setIsTesting(false);
    onShowToast(res.message);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-[#0F172A] border border-[#334155] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-4 bg-[#1E293B] border-b border-[#334155] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[#166534]/40 border border-[#22C55E]/40 rounded-xl text-[#22C55E]">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <span>Google Sheets API & Apps Script</span>
                <span className="text-[10px] bg-[#22C55E]/20 text-[#22C55E] px-2 py-0.5 rounded-full font-bold border border-[#22C55E]/30">
                  Live Sync
                </span>
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Simpan skor & statistik game otomatis ke Spreadsheet milikmu
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#334155] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex bg-[#0F172A] border-b border-[#334155] px-4 pt-2 gap-2 text-xs">
          <button
            onClick={() => setActiveTab('config')}
            className={`pb-2.5 px-3 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'config'
                ? 'border-[#22C55E] text-[#22C55E]'
                : 'border-transparent text-[#94A3B8] hover:text-white'
            }`}
          >
            <Save className="w-4 h-4" />
            <span>Pengaturan Sync</span>
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={`pb-2.5 px-3 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'code'
                ? 'border-[#38BDF8] text-[#38BDF8]'
                : 'border-transparent text-[#94A3B8] hover:text-white'
            }`}
          >
            <Copy className="w-4 h-4" />
            <span>Kode Apps Script</span>
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`pb-2.5 px-3 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'guide'
                ? 'border-[#FACC15] text-[#FACC15]'
                : 'border-transparent text-[#94A3B8] hover:text-white'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>Panduan Setup (3 Mnt)</span>
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs text-[#E2E8F0]">
          
          {/* TAB 1: CONFIGURATION */}
          {activeTab === 'config' && (
            <div className="space-y-4">
              <div className="p-3 bg-[#166534]/15 border border-[#22C55E]/30 rounded-xl text-[#22C55E] text-xs leading-relaxed">
                🚀 <strong>Penyimpanan Data Google Sheets:</strong> Integrasikan Web App API Google Apps Script untuk mencatat setiap hasil game (Skor, Karakter Burung, Monster Dikalahkan, Jarak) secara otomatis.
              </div>

              {/* Player Name Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#38BDF8] uppercase tracking-wider block">
                  Nama Player / Nickname
                </label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Contoh: Flappy_Pilot"
                  className="w-full bg-[#1E293B] border border-[#334155] focus:border-[#22C55E] rounded-xl px-3 py-2 text-white font-medium outline-none transition-all"
                />
              </div>

              {/* Web App URL Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#FACC15] uppercase tracking-wider block flex items-center justify-between">
                  <span>URL Web App Google Apps Script</span>
                  <a
                    href="https://script.google.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#38BDF8] hover:underline flex items-center gap-1 font-normal text-[10px]"
                  >
                    <span>Google Apps Script Console</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </label>
                <input
                  type="text"
                  value={webAppUrl}
                  onChange={(e) => setWebAppUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/AKfycbx.../exec"
                  className="w-full bg-[#1E293B] border border-[#334155] focus:border-[#22C55E] rounded-xl px-3 py-2 text-white font-mono text-xs outline-none transition-all"
                />
              </div>

              {/* Auto Sync Toggle */}
              <button
                onClick={() => setAutoSync(!autoSync)}
                className="w-full p-3 bg-[#1E293B] border border-[#334155] rounded-xl flex items-center justify-between hover:border-[#22C55E]/50 transition-all text-left"
              >
                <div>
                  <div className="font-bold text-white flex items-center gap-2">
                    <span>Otomatis Sync Setiap Game Over</span>
                    {autoSync && <span className="text-[9px] bg-[#22C55E] text-[#0F172A] font-extrabold px-1.5 py-0.5 rounded">AKTIF</span>}
                  </div>
                  <p className="text-[10px] text-[#94A3B8] mt-0.5">
                    Kirim data ke Google Sheets secara otomatis ketika burung menabrak rintangan
                  </p>
                </div>
                <div className={`w-10 h-6 rounded-full p-1 transition-colors ${autoSync ? 'bg-[#22C55E]' : 'bg-[#334155]'}`}>
                  <div className={`w-4 h-4 bg-white rounded-full transition-transform ${autoSync ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
              </button>

              {/* Test Button */}
              <div className="pt-2 flex gap-2">
                <button
                  onClick={handleTestConnection}
                  disabled={isTesting}
                  className="flex-1 bg-[#22C55E] hover:bg-[#16a34a] text-[#0F172A] font-black py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{isTesting ? 'Mengirim Data Test...' : 'Test Kirim Data ke Sheet'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: CODE */}
          {activeTab === 'code' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#38BDF8]">Kode API Google Apps Script (`Code.gs`)</span>
                <button
                  onClick={handleCopyCode}
                  className="bg-[#38BDF8] hover:bg-[#0284c7] text-[#0F172A] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all text-xs"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Tersalin!' : 'Salin Semua Kode'}</span>
                </button>
              </div>

              <div className="relative bg-[#020617] border border-[#334155] rounded-xl p-3 font-mono text-[11px] text-[#38BDF8] overflow-x-auto max-h-72 leading-relaxed">
                <pre>{APPS_SCRIPT_TEMPLATE}</pre>
              </div>
            </div>
          )}

          {/* TAB 3: SETUP GUIDE */}
          {activeTab === 'guide' && (
            <div className="space-y-3 leading-relaxed">
              <div className="p-3 bg-[#1E293B] border border-[#334155] rounded-xl space-y-2">
                <h3 className="font-extrabold text-[#FACC15] flex items-center gap-2 text-xs">
                  <Sparkles className="w-4 h-4" />
                  <span>Langkah-Langkah Setup Google Sheets (3 Menit):</span>
                </h3>
                <ol className="list-decimal list-inside space-y-2 text-[#CBD5E1] text-xs">
                  <li>
                    Buka Google Sheets baru di browser Anda: <a href="https://sheet.new" target="_blank" rel="noreferrer" className="text-[#38BDF8] underline font-bold">sheet.new</a>.
                  </li>
                  <li>
                    Di menu bagian atas Google Sheets, klik <strong>Ekstensi (Extensions)</strong> &rarr; <strong>Apps Script</strong>.
                  </li>
                  <li>
                    Buka tab <strong>"Kode Apps Script"</strong> di atas modal ini, klik tombol <strong>"Salin Semua Kode"</strong>.
                  </li>
                  <li>
                    Hapus semua isi kode default di editor Apps Script, lalu <strong>Paste</strong> seluruh kode yang disalin. Klik ikon Simpan (💾).
                  </li>
                  <li>
                    Klik tombol <strong>Deploy (Terapkan)</strong> di pojok kanan atas &rarr; <strong>Deployment baru (New deployment)</strong>.
                  </li>
                  <li>
                    Pilih jenis gear⚙️ &rarr; <strong>Aplikasi web (Web App)</strong>.
                  </li>
                  <li>
                    Atur <strong>"Jalankan sebagai" (Execute as)</strong>: <span className="text-[#22C55E] font-bold">Saya (Me)</span>, dan <strong>"Siapa yang memiliki akses" (Who has access)</strong>: <span className="text-[#FACC15] font-bold">Siapa saja (Anyone)</span>.
                  </li>
                  <li>
                    Klik <strong>Deploy</strong>, izinkan akses akun Google Anda, lalu <strong>Salin URL Aplikasi Web</strong>.
                  </li>
                  <li>
                    Paste URL tersebut ke dalam input <strong>"URL Web App Google Apps Script"</strong> di tab Pengaturan!
                  </li>
                </ol>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-[#1E293B] border-t border-[#334155] flex justify-between items-center text-xs">
          <span className="text-[#94A3B8]">
            Status: {webAppUrl ? <span className="text-[#22C55E] font-bold">URL Terhubung</span> : <span className="text-[#EF4444] font-bold">URL Belum Diisi</span>}
          </span>
          <button
            onClick={onClose}
            className="bg-[#38BDF8] hover:bg-[#0284c7] text-[#0F172A] font-black px-4 py-2 rounded-xl transition-all"
          >
            Tutup & Simpan
          </button>
        </div>

      </div>
    </div>
  );
};
