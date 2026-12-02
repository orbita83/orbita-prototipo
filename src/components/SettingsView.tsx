import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AppPreferences } from '../types';
import { soundEngine } from '../utils/soundEngine';

interface SettingsViewProps {
  open: boolean;
  preferences: AppPreferences;
  onClose: () => void;
  onUpdatePreferences: (patch: Partial<AppPreferences>) => void;
  onResetDemoData: () => void;
}

const SHNEIDERMAN_RULES = [
  {
    num: '01',
    title: 'Consistência de interface',
    detail:
      'Paleta 60-30-10 fixa, tipografia uniforme (Bricolage Grotesque + Plus Jakarta Sans), alvos de toque ≥ 44px e ícones coerentes nas 4 telas principais.',
  },
  {
    num: '02',
    title: 'Usabilidade universal e atalhos',
    detail:
      'Navegação por teclado, alto contraste WCAG AAA opcional, redução de movimento e atalhos rápidos no desktop (teclas 1–4 e N para nova atividade).',
  },
  {
    num: '03',
    title: 'Feedback informativo imediato',
    detail:
      'Barra de carga animada no foco, partículas de estrela (+★), acordes sintetizados em Web Audio API e avisos acessíveis em região aria-live.',
  },
  {
    num: '04',
    title: 'Diálogos com sensação de conclusão',
    detail:
      'Pulso estelar e banner ao concluir uma órbita de foco, iluminação de constelação com mensagem revelada e resgate explícito de conquistas.',
  },
  {
    num: '05',
    title: 'Prevenção de erros',
    detail:
      'Validação inline no formulário de atividades, bloqueio claro quando faltam estrelas e confirmação explícita antes de restaurar dados.',
  },
  {
    num: '06',
    title: 'Reversão fácil de ações',
    detail:
      'Concluir, desmarcar ou excluir qualquer tarefa exibe um botão instantâneo de "Desfazer", eliminando ansiedade ao explorar.',
  },
  {
    num: '07',
    title: 'Controle interno do usuário',
    detail:
      'Sem login obrigatório, edição livre do nome, silenciamento de sons, Escudo de Descanso sem punição e controle total de acessibilidade.',
  },
  {
    num: '08',
    title: 'Redução da carga de memória',
    detail:
      'Arquitetura enxuta de 4 telas (padrão mobile), tarefas e rotinas unificadas em Hoje, metadados limpos e ajustes em gaveta contextual.',
  },
];

export function SettingsView({
  open,
  preferences,
  onClose,
  onUpdatePreferences,
  onResetDemoData,
}: SettingsViewProps) {
  const [nameInput, setNameInput] = useState(preferences.studentName);
  const [showHciGuide, setShowHciGuide] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setNameInput(preferences.studentName);
  }, [preferences.studentName]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim() || 'Estudante';
    setNameInput(cleaned);
    soundEngine.playSoftClick();
    onUpdatePreferences({ studentName: cleaned });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-none sm:rounded-l-3xl bg-[var(--bg-canvas)] border-t sm:border-t-0 sm:border-l border-[var(--border-subtle)] shadow-2xl max-h-[90vh] sm:max-h-screen flex flex-col overflow-hidden">
        {/* Mobile grab bar */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-600/70" aria-hidden="true" />
        </div>

        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div>
            <h2
              id="settings-drawer-title"
              className="text-lg font-semibold text-[var(--text-primary)]"
            >
              Ajustes e acessibilidade
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Preferências salvas localmente, sem necessidade de login
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar ajustes"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5 pb-safe">
          {/* Name Preference */}
          <form
            onSubmit={handleSaveName}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3"
          >
            <label
              htmlFor="student-name-input"
              className="block text-sm font-semibold text-[var(--text-primary)]"
            >
              Como prefere ser chamado?
            </label>
            <div className="flex gap-2">
              <input
                id="student-name-input"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={28}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] text-sm font-semibold hover:brightness-105 transition-all whitespace-nowrap shrink-0"
              >
                Salvar
              </button>
            </div>
          </form>

          {/* Audio & Accessibility Switches */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)]">
            <div className="p-4 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  {preferences.soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-[var(--accent-gold)]" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[var(--text-muted)]" aria-hidden="true" />
                  )}
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Efeitos sonoros e foco zen
                  </h3>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Acordes suaves ao concluir tarefas e iluminar estrelas.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.soundEnabled}
                aria-label="Alternar efeitos sonoros"
                onClick={() => {
                  const next = !preferences.soundEnabled;
                  onUpdatePreferences({ soundEnabled: next });
                  if (next) {
                    soundEngine.setEnabled(true);
                    soundEngine.playTaskComplete();
                  }
                }}
                className={`min-h-[44px] min-w-[64px] px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  preferences.soundEnabled
                    ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] border-[var(--accent-gold)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                }`}
              >
                {preferences.soundEnabled ? 'Ativo' : 'Mudo'}
              </button>
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-4 bg-[var(--bg-canvas)]/35">
              <span className="text-xs text-[var(--text-secondary)]">
                Ouvir prévia do acorde cósmico
              </span>
              <button
                type="button"
                disabled={!preferences.soundEnabled}
                onClick={() => soundEngine.playStarLight()}
                className="min-h-[40px] px-3.5 rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-gold)] transition-colors disabled:opacity-45 whitespace-nowrap"
              >
                Testar som
              </button>
            </div>

            <div className="p-4 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[var(--accent-indigo)]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Modo Alto Contraste
                  </h3>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Reforça contornos e leitura máxima (WCAG AAA).
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.highContrast}
                aria-label="Alternar modo alto contraste"
                onClick={() => {
                  soundEngine.playSoftClick();
                  onUpdatePreferences({ highContrast: !preferences.highContrast });
                }}
                className={`min-h-[44px] min-w-[64px] px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  preferences.highContrast
                    ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] border-[var(--accent-gold)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                }`}
              >
                {preferences.highContrast ? 'Ativo' : 'Padrão'}
              </button>
            </div>

            <div className="p-4 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--accent-indigo)]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Reduzir animações
                  </h3>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Desativa órbitas contínuas e partículas para conforto visual.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.reduceMotion}
                aria-label="Alternar redução de animações"
                onClick={() => {
                  soundEngine.playSoftClick();
                  onUpdatePreferences({ reduceMotion: !preferences.reduceMotion });
                }}
                className={`min-h-[44px] min-w-[64px] px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  preferences.reduceMotion
                    ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] border-[var(--accent-gold)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                }`}
              >
                {preferences.reduceMotion ? 'Ativo' : 'Normal'}
              </button>
            </div>
          </section>

          {/* Collapsible Shneiderman HCI Guide */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                soundEngine.playSoftClick();
                setShowHciGuide((s) => !s);
              }}
              aria-expanded={showHciGuide}
              className="w-full min-h-[52px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-surface-elevated)]/50 transition-colors"
            >
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Fundamentos de IHC e Regras de Shneiderman
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Critérios de design, WCAG AA e ergonomia aplicados
                </p>
              </div>
              {showHciGuide ? (
                <ChevronUp className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
              )}
            </button>

            {showHciGuide && (
              <div className="px-4 pb-4 border-t border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
                {SHNEIDERMAN_RULES.map((rule) => (
                  <div key={rule.num} className="py-3 flex items-start gap-2.5">
                    <span className="font-mono text-xs text-[var(--accent-gold)] pt-0.5 tabular-nums shrink-0">
                      {rule.num}.
                    </span>
                    <div className="space-y-0.5">
                      <h4 className="text-xs font-semibold text-[var(--text-primary)]">
                        {rule.title}
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {rule.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Safe Reset Demo Data */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Dados do protótipo
            </h3>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSoftClick();
                  setConfirmReset(true);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Restaurar dados iniciais
              </button>
            ) : (
              <div className="rounded-xl bg-[var(--semantic-danger)]/10 border border-[var(--semantic-danger)]/35 p-3 space-y-3">
                <p className="text-xs text-[var(--text-primary)]">
                  Tem certeza? Suas alterações locais serão substituídas pelos dados de demonstração.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[40px] px-3.5 rounded-lg bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemoData();
                      setConfirmReset(false);
                      setNameInput('Luna');
                      onClose();
                    }}
                    className="min-h-[40px] px-3.5 rounded-lg bg-[var(--semantic-danger)] text-[#0B101E] text-xs font-semibold"
                  >
                    Confirmar restauração
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
