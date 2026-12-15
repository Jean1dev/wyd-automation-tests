import { describe, expect, it } from 'vitest';
import { restorableColumns } from '../../src/db/seed.ts';
import { gameTarget, persistEnabled } from '../../src/persist/enabled.ts';
import { collect } from '../../src/persist/results.ts';

describe('persistEnabled', () => {
  it('desligada por padrão', () => {
    expect(persistEnabled([], {})).toBe(false);
    expect(persistEnabled(['03'], { WYD_PERSIST: '' })).toBe(false);
    expect(persistEnabled([], { WYD_PERSIST: '0' })).toBe(false);
  });
  it('--persist liga numa execução', () => {
    expect(persistEnabled(['03', '--persist'], {})).toBe(true);
  });
  it('WYD_PERSIST liga por padrão', () => {
    for (const v of ['1', 'true', 'ON', ' sim ']) expect(persistEnabled([], { WYD_PERSIST: v })).toBe(true);
  });
  it('--no-persist vence a variável e a flag', () => {
    expect(persistEnabled(['--no-persist'], { WYD_PERSIST: '1' })).toBe(false);
    expect(persistEnabled(['--persist', '--no-persist'], {})).toBe(false);
  });
  it('target padrão é o Railway', () => {
    expect(gameTarget({})).toBe('reseau.proxy.rlwy.net:56950');
    expect(gameTarget({ WYD_TARGET: ' localhost:8281 ' })).toBe('localhost:8281');
  });
});

describe('restorableColumns', () => {
  it('só as colunas do retrato que ainda existem, sem as protegidas', () => {
    const snap = ['level', 'coin', 'id', 'name', 'coluna_removida', 'special'];
    const now = ['id', 'account_id', 'slot', 'name', 'level', 'coin', 'special', 'coluna_nova'];
    expect(restorableColumns(snap, now, ['id', 'account_id', 'slot', 'name'])).toEqual(['level', 'coin', 'special']);
  });
});

describe('collect', () => {
  it('um relatório por caso (npm run quest) e o summary como principal', () => {
    const reports = new Map<string, Record<string, unknown>>([
      ['SM-01', { quest: '00', id: 'SM-01', title: 't', type: 'feliz', status: 'passa', account: 'bot1', char: 'botx', evidence: { a: 1 }, startedAt: 's', finishedAt: 'f' }],
      ['summary', { quest: '00', cases: [{ id: 'SM-01', status: 'passa' }] }],
    ]);
    const { main, cases } = collect(reports);
    expect(main).toEqual({ quest: '00', cases: [{ id: 'SM-01', status: 'passa' }] });
    expect(cases).toEqual([{ case_id: 'SM-01', title: 't', type: 'feliz', status: 'passa', note: undefined, error: undefined, account: 'bot1', char_name: 'botx', evidence: { a: 1 }, started_at: 's', finished_at: 'f' }]);
  });
  it('casos dentro do relatório principal (cenários como o da guilda)', () => {
    const { main, cases } = collect(new Map([['', { scenario: 'guild', verdict: 'pass', cases: [{ id: 'GD-01', status: 'passa', note: 'ok' }, { nada: 1 }] }]]));
    expect(main?.scenario).toBe('guild');
    expect(cases.map((k) => [k.case_id, k.status, k.note])).toEqual([['GD-01', 'passa', 'ok']]);
  });
  it('sem casos: só o relatório principal', () => {
    expect(collect(new Map([['', { scenario: 'training-field-lv35', outcome: 'done' }]])).cases).toEqual([]);
  });
});
