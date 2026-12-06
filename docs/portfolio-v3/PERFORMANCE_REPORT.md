Lighthouse 13.7.0, public Arabic homepage, mobile defaults, one run.
performance 76
accessibility 100
best-practices 100
seo 100
agentic-browsing 100
largest-contentful-paint 1.6 s
cumulative-layout-shift 0
total-blocking-time 1,080 ms
first-contentful-paint 1.3 s
Reproduce using npx --yes lighthouse@13.7.0 against the public Arabic homepage with a Chromium binary configured via CHROME_PATH, headless mode and JSON output. One synthetic run does not establish field Core Web Vitals, including INP, or cold-start distribution.
English mobile Lighthouse attempt returned HTTP 503 and produced no valid score. The Arabic trace identified six long tasks, with the two largest at 640 ms (unattributed) and 481 ms (document URL). Investigate main-thread work before attributing it to a specific feature.
English retry, Lighthouse 13.7.0, mobile defaults: performance=78, accessibility=100, best-practices=100, seo=100, agentic-browsing=100. LCP 1.6 s, CLS 0, TBT 880 ms. This is a successful single lab run after the earlier 503.
