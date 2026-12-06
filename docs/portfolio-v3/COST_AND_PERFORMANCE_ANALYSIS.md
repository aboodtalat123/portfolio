# Cost and performance analysis

| Strategy | Availability | Freshness and operational cost |
| --- | --- | --- |
| Build-time snapshot | Generated pages survive intelligence and database outages | Rebuild on approved publish; simple to audit and roll back |
| Timed ISR | A cached page may remain usable during fetch failure | More cache states and potential stale regions; verify before enabling |
| Signed on-demand revalidation | Targeted refresh after approved release | Requires authenticated trigger, replay protection and invalidation monitoring |
| Per-request SSR | Depends on the upstream for every request | Current content immediately, with higher latency and more compute |

Choose build-time snapshots for the proof. Compare an approved publish-triggered build and ISR later with release-relative freshness metrics. Measure first byte and LCP for warm and cold public requests separately from assistant first useful response and completion time. A short BFF timeout necessarily returns an unavailable state during a long backend cold start. Do not keep the free service awake with synthetic traffic.

Planning prices in USD before tax and overages: Vercel lists Hobby at 0 and Pro at 20 per month. Confirm the project's eligibility and usage before selecting a tier. Supabase lists Free with 500 MB database storage and Pro from 25 per month. Render free web services can spin down after 15 idle minutes and may take roughly a minute to resume. Render advertises always-on compute from 7 per month. These are pricing references, with provider tokens, speech, traffic, storage and team usage billed separately where applicable. The all-paid illustrative entry sum is 52 per month before those additions. No services were purchased.

Sources: [Vercel pricing](https://vercel.com/pricing), [Vercel Hobby terms](https://vercel.com/docs/plans/hobby), [Render free service limits](https://render.com/docs/free), [Render plan pricing](https://render.com/pricing), [Supabase pricing](https://supabase.com/pricing).
