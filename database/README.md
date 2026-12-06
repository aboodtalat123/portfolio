# Disposable PostgreSQL verification

Use PostgreSQL 16 or later on a dedicated loopback port, with a fresh database and migration administrator. Never point these scripts to a hosted database. The test harness defaults to WSL Ubuntu-24.04 on Windows, or local psql on Linux. Set M01B_TEST_PORT, M01B_TEST_DB and M01B_TEST_ADMIN for the test cluster. Use a dedicated cluster because the script creates test login roles.

1. Run python database/scripts/test_publication.py. It applies migrations twice, imports the accepted snapshot, and tests publication through actual restricted logins. It leaves the baseline release active in the test database.
2. Start a published ASP.NET Core build with ConnectionStrings__PublishedKnowledge pointing to that database as m01b_test_reader. Set Knowledge__AssistantServiceSecret to a local test value and confirm /api/health reports assistant=not_configured.
3. Run npm ci, npm run snapshot and npm run build in poc/frontend. Snapshot refresh reads INTELLIGENCE_ORIGIN. Start Next.js with the same origin variable, PORTFOLIO_FRONTEND_ORIGIN, and the matching server-only ASSISTANT_SERVICE_SECRET. Use ports 5302 and 3302 or override M01B_BACKEND and POC_FRONTEND for tests.
4. Run python tests/browser/m01b_contract.py and python tests/browser/m01a_poc.py with POC_FRONTEND set. To prove a real mismatch, publish the same approved revision set as a new release, keeping the earlier frontend build, and invoke m01b_contract.py --release-changed.
5. Stop only the disposable database. Keep the frontend and backend running. Run m01b_contract.py --database-offline and m01a_poc.py --offline.
6. Keep the generated local snapshot out of Git. The committed snapshot is the accepted M01 fallback used for unconfigured compatibility builds.
