#!/bin/sh
# T-93 Reviewer: old proofs run again at 667ceb3. Run from the project folder: sh evidence/T-93/run-proofs.sh
E=evidence/T-93
npm run build > $E/build.txt 2>&1; echo "build exit $?" >> $E/build.txt
npx vitest run --config evidence/T-91/vitest.config.ts evidence/T-91/t91.test.ts --silent=false --reporter=verbose > $E/t91-vitest.txt 2>&1; echo "exit $?" >> $E/t91-vitest.txt
npx vitest run --config evidence/T-91/vitest-t89.config.ts --silent=false --reporter=verbose > $E/t89-vitest.txt 2>&1; echo "exit $?" >> $E/t89-vitest.txt
npx vitest run --config evidence/T-91/vitest-old.config.ts --silent=false --reporter=verbose > $E/proof-vitest.txt 2>&1; echo "exit $?" >> $E/proof-vitest.txt
npm test > $E/npm-test.txt 2>&1; echo "exit $?" >> $E/npm-test.txt
npx playwright test --config evidence/T-91/playwright.config.ts --output $E/test-results-t91 > $E/t91-e2e.txt 2>&1; echo "exit $?" >> $E/t91-e2e.txt
npx playwright test --config evidence/T-91/playwright-t89.config.ts --output $E/test-results-t89 > $E/t89-e2e.txt 2>&1; echo "exit $?" >> $E/t89-e2e.txt
npx playwright test --config evidence/T-91/playwright-t86.config.ts --output $E/test-results-t86 > $E/t86-e2e.txt 2>&1; echo "exit $?" >> $E/t86-e2e.txt
npx playwright test --config evidence/T-91/playwright-t83.config.ts --output $E/test-results-t83 > $E/t83-e2e.txt 2>&1; echo "exit $?" >> $E/t83-e2e.txt
npx playwright test --output $E/test-results > $E/e2e-all.txt 2>&1; echo "exit $?" >> $E/e2e-all.txt
python ~/.claude/agent-team/scripts/scan.py "F:\Church Manager App" > $E/scan.txt 2>&1; echo "exit $?" >> $E/scan.txt
echo ALL DONE
