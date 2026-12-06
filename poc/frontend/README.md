# M01-A local proof

Requires .NET 10, Node 24, npm, and Python Playwright with Chromium for the browser test. Use a credential-free backend configuration. Confirm /api/health reports assistant=not_configured before running the proof so chat stays in local reference mode.

From the repository root, publish the backend using:

```powershell
dotnet publish src/Portfolio.Web -c Release -o tmp/m01a-backend
Set-Location tmp/m01a-backend
$env:ASPNETCORE_ENVIRONMENT='Production'
dotnet Portfolio.Web.dll --urls http://127.0.0.1:5301
```

In another terminal, start the frontend:

```powershell
Set-Location poc/frontend
npm ci
npm run snapshot
npm run build
npm run start -- --hostname 127.0.0.1 --port 3301
```

The committed snapshot can be built without starting the backend. Snapshot refresh is an explicit operation. INTELLIGENCE_ORIGIN and PORTFOLIO_FRONTEND_ORIGIN override the local server defaults. Configure both explicitly if ports or hostnames change.

With both processes running, run python tests/browser/m01a_poc.py from the repository root. Stop only the backend and run python tests/browser/m01a_poc.py --offline. The second test uses a new browser instance and checks every page before checking the chat failure. To return to the online test, restart the backend. None of these steps require hosted infrastructure.
