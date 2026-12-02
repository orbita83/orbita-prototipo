import { useEffect, useRef, useState } from 'react';
import { X, Star } from 'lucide-react';
import type { EnergyLevel, TaskItem, TaskKind, TaskSubject } from '../types';
import { soundEngine } from '../utils/soundEngine';

interface TaskSheetProps {
  open: boolean;
  defaultDayOffset: number;
  editingTask: TaskItem | null;
  onClose: () => void;
  onSave: (payload: Omit<TaskItem, 'id' | 'completed'>, existingId?: string) => void;
  onDelete?: (id: string) => void;
}

const SUBJECTS: TaskSubject[] = ['Estudos', 'Rotina', 'Leitura', 'Bem-estar'];
const ENERGIES: { value: EnergyLevel; label: string; stars: number; minutes: number }[] = [
  { value: 'Leve', label: 'Leve', stars: 1, minutes: 10 },
  { value: 'Moderada', label: 'Moderada', stars: 2, minutes: 25 },
  { value: 'Profunda', label: 'Profunda', stars: 3, minutes: 40 },
];

export function TaskSheet({
  open,
  defaultDayOffset,
  editingTask,
  onClose,
  onSave,
  onDelete,
}: TaskSheetProps) {
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<TaskKind>('tarefa');
  const [subject, setSubject] = useState<TaskSubject>('Estudos');
  const [energy, setEnergy] = useState<EnergyLevel>('Moderada');
  const [estimatedMinutes, setEstimatedMinutes] = useState(25);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setKind(editingTask.kind);
      setSubject(editingTask.subject);
      setEnergy(editingTask.energy);
      setEstimatedMinutes(editingTask.estimatedMinutes);
      setNotes(editingTask.notes ?? '');
    } else {
      setTitle('');
      setKind('tarefa');
      setSubject('Estudos');
      setEnergy('Moderada');
      setEstimatedMinutes(25);
      setNotes('');
    }
    setError('');
    const timer = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(timer);
  }, [open, editingTask]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const selectedEnergy = ENERGIES.find((e) => e.value === energy) ?? ENERGIES[1];

  const handleEnergyPick = (level: EnergyLevel) => {
    soundEngine.playSoftClick();
    setEnergy(level);
    const meta = ENERGIES.find((e) => e.value === level);
    if (meta && !editingTask) {
      setEstimatedMinutes(meta.minutes);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length < 3) {
      setError('Digite um título curto com pelo menos 3 caracteres.');
      inputRef.current?.focus();
      return;
    }

    onSave(
      {
        title: trimmed,
        kind,
        subject,
        energy,
        starsReward: selectedEnergy.stars,
        estimatedMinutes: Math.max(5, Math.min(180, Number(estimatedMinutes) || 15)),
        dayOffset: editingTask ? editingTask.dayOffset : defaultDayOffset,
        notes: notes.trim() || undefined,
      },
      editingTask?.id,
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-600/70" aria-hidden="true" />
        </div>

        <div className="flex items-center justify-between px-5 pt-3 pb-4 border-b border-[var(--border-subtle)]">
          <h2 id="task-sheet-title" className="text-lg font-semibold text-[var(--text-primary)]">
            {editingTask ? 'Editar atividade' : 'Nova atividade'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-5 space-y-5">
          {/* Tipo: Tarefa ou Rotina */}
          <div>
            <span className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
              Tipo de atividade
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
              {(
                [
                  { id: 'tarefa', label: 'Tarefa pontual' },
                  { id: 'rotina', label: 'Rotina diária' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playSoftClick();
                    setKind(opt.id);
                  }}
                  className={`min-h-[44px] px-3 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    kind === opt.id
                      ? 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Título */}
          <div>
            <label
              htmlFor="task-title-input"
              className="block text-sm font-medium text-[var(--text-secondary)] mb-2"
            >
              O que você quer realizar?
            </label>
            <input
              ref={inputRef}
              id="task-title-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="Ex: Revisar mapa mental de Química"
              maxLength={90}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-base focus:border-[var(--accent-gold)] focus:outline-none transition-colors"
            />
            {error && (
              <p role="alert" className="mt-2 text-sm text-[var(--semantic-danger)]">
                {error}
              </p>
            )}
          </div>

          {/* Área */}
          <div>
            <span className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
              Área
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SUBJECTS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    soundEngine.playSoftClick();
                    setSubject(item);
                  }}
                  className={`min-h-[44px] px-3 rounded-xl text-sm font-medium border transition-colors whitespace-nowrap ${
                    subject === item
                      ? 'bg-[var(--accent-indigo)]/20 border-[var(--accent-indigo)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Nível de energia & recompensa de estrelas */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-[var(--text-secondary)]">
                Esforço estimado
              </span>
              <span className="text-xs text-[var(--accent-gold)] font-mono tabular-nums flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                +{selectedEnergy.stars} {selectedEnergy.stars === 1 ? 'estrela' : 'estrelas'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {ENERGIES.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleEnergyPick(opt.value)}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-sm font-medium border transition-colors flex flex-col items-center justify-center ${
                    energy === opt.value
                      ? 'bg-[var(--accent-gold)]/15 border-[var(--accent-gold)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
                    +{opt.stars}★
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Duração e nota opcional */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="task-minutes-input"
                className="block text-sm font-medium text-[var(--text-secondary)] mb-2"
              >
                Tempo (min)
              </label>
              <input
                id="task-minutes-input"
                type="number"
                min={5}
                max={180}
                step={5}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-mono tabular-nums text-base focus:border-[var(--accent-gold)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="task-notes-input"
                className="block text-sm font-medium text-[var(--text-secondary)] mb-2"
              >
                Lembrete opcional
              </label>
              <input
                id="task-notes-input"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: páginas 42 a 56"
                maxLength={120}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-sm focus:border-[var(--accent-gold)] focus:outline-none"
              />
            </div>
          </div>

          {/* Ações */}
          <div className="pt-2 pb-safe flex items-center gap-3">
            {editingTask && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingTask.id);
                  onClose();
                }}
                className="min-h-[48px] px-4 rounded-xl border border-[var(--semantic-danger)]/40 text-[var(--semantic-danger)] hover:bg-[var(--semantic-danger)]/10 text-sm font-medium transition-colors whitespace-nowrap"
              >
                Excluir
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] px-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-sm font-medium transition-colors whitespace-nowrap"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-ink)] hover:brightness-105 active:scale-[0.98] text-sm font-semibold transition-all whitespace-nowrap"
            >
              {editingTask ? 'Salvar alterações' : 'Adicionar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
