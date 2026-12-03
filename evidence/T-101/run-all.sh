#!/bin/sh
# T-101 Reviewer final pass: everything in sequence, nothing in parallel. Run from the project folder: sh evidence/T-101/run-all.sh
E=evidence/T-101
export PYTHONIOENCODING=utf-8
python ~/.claude/agent-team/scripts/scan.py "F:\Church Manager App" > $E/scan.txt 2>&1; echo "exit $?" >> $E/scan.txt
npm run build > $E/build.txt 2>&1; echo "build exit $?" >> $E/build.txt
npx tsc --noEmit -p . > $E/tsc.txt 2>&1; echo "exit $?" >> $E/tsc.txt
npm test > $E/npm-test.txt 2>&1; echo "exit $?" >> $E/npm-test.txt
npm run e2e -- --output $E/test-results > $E/e2e-all.txt 2>&1; echo "exit $?" >> $E/e2e-all.txt
echo MAIN DONE > $E/run-all.log
npx vitest run --config evidence/T-91/vitest-old.config.ts --silent=false --reporter=verbose > $E/proof-vitest.txt 2>&1; echo "exit $?" >> $E/proof-vitest.txt
npx vitest run --config evidence/T-91/vitest-t89.config.ts --silent=false --reporter=verbose > $E/t89-vitest.txt 2>&1; echo "exit $?" >> $E/t89-vitest.txt
npx vitest run --config evidence/T-91/vitest.config.ts evidence/T-91/t91.test.ts --silent=false --reporter=verbose > $E/t91-vitest.txt 2>&1; echo "exit $?" >> $E/t91-vitest.txt
npx vitest run --config evidence/T-93/vitest.config.ts evidence/T-93/t93.test.ts --silent=false --reporter=verbose > $E/t93-vitest.txt 2>&1; echo "exit $?" >> $E/t93-vitest.txt
npx vitest run --config evidence/T-94/vitest.config.ts --silent=false --reporter=verbose > $E/t93-as-t94-vitest.txt 2>&1; echo "exit $?" >> $E/t93-as-t94-vitest.txt
npx vitest run --config evidence/T-95/vitest.config.ts evidence/T-95/attack.test.ts --silent=false --reporter=verbose > $E/attack-vitest.txt 2>&1; echo "exit $?" >> $E/attack-vitest.txt
npx vitest run --config evidence/T-98/vitest.config.ts evidence/T-97/attack.test.ts --silent=false --reporter=verbose > $E/attack-t97-vitest.txt 2>&1; echo "exit $?" >> $E/attack-t97-vitest.txt
echo VITEST PROOFS DONE >> $E/run-all.log
npx playwright test --config evidence/T-91/playwright-t83.config.ts --output $E/test-results-t83 > $E/t83-e2e.txt 2>&1; echo "exit $?" >> $E/t83-e2e.txt
npx playwright test --config evidence/T-91/playwright-t86.config.ts --output $E/test-results-t86 > $E/t86-e2e.txt 2>&1; echo "exit $?" >> $E/t86-e2e.txt
npx playwright test --config evidence/T-91/playwright-t89.config.ts --output $E/test-results-t89 > $E/t89-e2e.txt 2>&1; echo "exit $?" >> $E/t89-e2e.txt
npx playwright test --config evidence/T-91/playwright.config.ts --output $E/test-results-t91 > $E/t91-e2e.txt 2>&1; echo "exit $?" >> $E/t91-e2e.txt
npx playwright test --config evidence/T-93/playwright.config.ts --output $E/test-results-t93 > $E/t93-e2e.txt 2>&1; echo "exit $?" >> $E/t93-e2e.txt
npx playwright test --config evidence/T-95/playwright.config.ts --output $E/test-results-t95 > $E/t95-e2e.txt 2>&1; echo "exit $?" >> $E/t95-e2e.txt
echo ALL DONE >> $E/run-all.log
