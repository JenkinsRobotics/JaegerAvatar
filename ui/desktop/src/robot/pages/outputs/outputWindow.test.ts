import { expect, test, vi } from 'vitest';
import { outputBg, outputOf, outputUrl, popOutOutput } from './outputWindow.ts';
import { load } from './virtualDisplays.ts';

test('an output window is named by its address or by its display id', () => {
  expect(outputBg('?surface=display&bg=green')).toBe('green');
  expect(outputBg('?surface=display&bg=clear')).toBe('clear');
  expect(outputBg('?surface=display&id=outclear')).toBe('clear');
  expect(outputBg('?surface=display&id=avatar')).toBeNull();
  expect(outputBg('?surface=display&bg=room')).toBeNull();
  expect(outputOf('outgreen')).toBe('green');
  expect(outputUrl('green', 'http://127.0.0.1:8796')).toBe('http://127.0.0.1:8796/?surface=display&bg=green');
});

test('opening an output lists it once among the displays and opens the page that reads its id', async () => {
  localStorage.clear();
  const spy = vi.spyOn(window, 'open').mockReturnValue({ closed: false, close() {} } as Window);
  try {
    await popOutOutput('green'); await popOutOutput('green');
    expect(load().map(d => d.id)).toEqual(['outgreen']);
    expect(outputBg(String(spy.mock.calls[0][0]).slice(1))).toBe('green');
  } finally { spy.mockRestore(); }
});
