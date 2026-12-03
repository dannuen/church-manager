#!/bin/sh
# Held probes and the e2e copies, one after another, on the temp build of 7184d75. Nothing runs at the same time.
cd "/f/Church Manager App"
export CM_MAIN="C:/Users/danng/AppData/Local/Temp/t139-out/main/index.js"
E=evidence/T-139
run() { out=$1; shift; "$@" > $E/$out 2>&1; echo "exit $?" >> $E/$out; }
run held-t133-e2e.txt npx playwright test --config $E/held-t133/playwright.config.ts
run held-t134-e2e.txt npx playwright test --config $E/held-t134/playwright.config.ts
run held-t137-e2e.txt npx playwright test --config $E/held-t137/playwright.config.ts
run held-t127-e2e.txt npx playwright test --config $E/held-t127/playwright.config.ts
run held-t126-e2e.txt npx playwright test --config evidence/T-126/playwright.config.ts --output $E/test-results-held
run held-t131-e2e.txt npx playwright test --config evidence/T-131/playwright.config.ts --output $E/test-results-held
run held-t126-main.txt npx vitest run --config evidence/T-126/vitest.config.ts
run held-t131-main.txt npx vitest run --config evidence/T-131/vitest.config.ts
run e2e-copy-full.txt npx playwright test --config $E/e2e-copy/playwright.config.ts
run npm-test.txt npm test
run speed-alone.txt npx vitest run tests/main/speed.test.ts
run lists-rename-alone.txt npx playwright test --config $E/e2e-copy/playwright.config.ts lists.spec.ts -g "rename Tín hữu"
run tsc.txt npx tsc --noEmit -p .
echo ALL-DONE > $E/held-done.txt
