#!/bin/sh
# Held probes and the e2e copies, one after another, on the temp build of 3413091.
cd "/f/Church Manager App"
export CM_MAIN="C:/Users/danng/AppData/Local/Temp/t137-out/main/index.js"
E=evidence/T-137
npx playwright test --config $E/held-t133/playwright.config.ts --output $E/test-results-held > $E/held-t133-e2e.txt 2>&1; echo "exit $?" >> $E/held-t133-e2e.txt
npx playwright test --config evidence/T-126/playwright.config.ts --output $E/test-results-held > $E/held-t126-e2e.txt 2>&1; echo "exit $?" >> $E/held-t126-e2e.txt
npx playwright test --config evidence/T-131/playwright.config.ts --output $E/test-results-held > $E/held-t131-e2e.txt 2>&1; echo "exit $?" >> $E/held-t131-e2e.txt
npx playwright test --config $E/held-t127/playwright.config.ts --output $E/test-results-held > $E/held-t127-e2e.txt 2>&1; echo "exit $?" >> $E/held-t127-e2e.txt
npx vitest run --config evidence/T-126/vitest.config.ts > $E/held-t126-main.txt 2>&1; echo "exit $?" >> $E/held-t126-main.txt
npx vitest run --config evidence/T-131/vitest.config.ts > $E/held-t131-main.txt 2>&1; echo "exit $?" >> $E/held-t131-main.txt
npx playwright test --config $E/e2e-copy/playwright.config.ts --output $E/test-results-held > $E/e2e-copy-full.txt 2>&1; echo "exit $?" >> $E/e2e-copy-full.txt
echo ALL-DONE > $E/held-done.txt
