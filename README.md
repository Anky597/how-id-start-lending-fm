# How I'd Start Solving This · Lending Foundation Models

A short, single-column interactive engineering note on sequence models for lending, joint fusion, auditable attributions, and closed-loop RSI retraining.

No frameworks, no build step, zero external JS dependencies.

## Structure

1. **Opening Hook & Figure 1** — Two synthetic borrowers with mathematically identical 24-month summary statistics (`CIBIL 718`, `avg_util = 44%`, `max_dpd = 30`, `inquiries_12m = 3`) and opposite behavioral trajectories. One slider moves Borrower A's 30-DPD event across 24 months so you can watch the static GBDT stay frozen at `6.8%` while the sequence PD and LOWO reason update live.
2. **Proposed Methodology** — Three direct steps addressing the three production walls: joint-fusion tokenization, auditable window attributions with OOT/swap-set benchmarking, and closed-loop RSI failure mining.
3. **Relevant Work** — A concise table of shipped production systems and benchmarks mapped to lending.

## Publish on GitHub Pages

1. Push the contents of this folder (`index.html`, `styles.css`, `app.js`, `README.md`) to a public GitHub repo (e.g., `how-id-start-lending-fm`).
2. Open **Settings → Pages** in the repo.
3. Choose **Deploy from a branch** → `main` / `/ (root)` → **Save**. Your link (`https://anky597.github.io/how-id-start-lending-fm/`) goes live in ~60 seconds.
