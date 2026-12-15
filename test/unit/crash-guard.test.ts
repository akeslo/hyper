import test from 'ava';

import CrashGuard from '../../app/utils/crash-guard';

test('a renderer that keeps crashing is not reloaded forever', (t) => {
  const guard = new CrashGuard(3, 1000);
  t.deepEqual(
    [0, 10, 20, 30].map((now) => guard.allow(now)),
    [true, true, true, false]
  );
});

test('old crashes are forgotten', (t) => {
  const guard = new CrashGuard(1, 1000);
  t.true(guard.allow(0));
  t.false(guard.allow(500));
  t.true(guard.allow(1600));
});
