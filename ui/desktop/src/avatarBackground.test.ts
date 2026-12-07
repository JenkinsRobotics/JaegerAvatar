import { expect, test } from 'vitest';
import { withBackground } from './avatarBackground';

test('the renderer is asked for green, and left as it is for the room or with no choice', () => {
  expect(withBackground('http://127.0.0.1:5/host/index.html?token=t&preview=1', 'green')).toBe('http://127.0.0.1:5/host/index.html?token=t&preview=1&bg=green');
  expect(withBackground('http://x/host', 'green')).toBe('http://x/host?bg=green');
  expect(withBackground('http://x/host?token=t', 'room')).toBe('http://x/host?token=t');
  expect(withBackground('http://x/host?token=t', null)).toBe('http://x/host?token=t');
  expect(withBackground('', 'green')).toBe('');
});
