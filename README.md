## LeoAds Budget Brain (Hackathon)

Simple full-stack app that recommends a monthly ad budget split across Google, Meta, TikTok, and LinkedIn using a structured funnel model, Monte Carlo uncertainty, and Gemini-informed priors with citations.

### Prereqs
- Node.js 18+ and npm
- Gemini API key from Google's AI Studio

### Setup
1) Create an `.env` in `server/`:

```
GEMINI_API_KEY=YOUR_KEY
PORT=8787
```


2) Run dev (two terminals):

```
cd /Users/lizhuolun/cursor/Leo/server && npm run dev
cd /Users/lizhuolun/cursor/Leo/web && npm run dev
```

Open http://localhost:5173

### API quick test

```
curl -s http://localhost:8787/health | cat

curl -s -X POST http://localhost:8787/api/prior \
  -H 'Content-Type: application/json' \
  -d '{"companyName":"Acme SaaS","goal":"demos"}' | cat

curl -s -X POST http://localhost:8787/api/optimize \
  -H 'Content-Type: application/json' \
  -d '{
    "budget": 5000,
    "goal": "conversions",
    "priors": {
      "Google": {"cpm":[5,15],"ctr":[0.01,0.04],"cvr":[0.02,0.08]},
      "Meta": {"cpm":[3,12],"ctr":[0.008,0.03],"cvr":[0.01,0.05]},
      "TikTok": {"cpm":[2,10],"ctr":[0.01,0.05],"cvr":[0.005,0.03]},
      "LinkedIn": {"cpm":[8,30],"ctr":[0.005,0.02],"cvr":[0.02,0.06]}
    },
    "constraints": {"minPct": {"LinkedIn": 0.2}}
  }' | cat
```

### Notes
- The app fetches CPM/CTR/CVR ranges via Gemini and includes citations. You can edit assumptions in the UI (assumptions panel) and re-run optimization.
- The optimizer uses a simple funnel (impressions → clicks → conversions) with Monte Carlo to show uncertainty (p10–p90) and a grid search over allocation splits.


