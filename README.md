# LivabilityOS — Downtown Toronto Housing & Livability Quantifier

**LivabilityOS** is a multi-criteria decision analysis (MCDA) web application built to help renters and buyers evaluate Downtown Toronto neighborhoods using customizable quantitative weights. 

Built and shipped in 90 minutes at the **Supabase × Codex Community Builder Day (Toronto)**.

🔗 **[Live Demo](https://livabilityos.ai.studio)**

---

## Overview

Choosing where to live in Downtown Toronto requires balancing competing urban trade-offs—such as proximity to TTC subway/streetcar lines versus street noise, or high walkability versus access to green space. Standard real estate filters treat these factors as binary checkboxes rather than weighted preferences.

**LivabilityOS** solves this by scoring and ranking Downtown Toronto neighborhoods across **six core livability dimensions**, persisting user-defined weight profiles and side-by-side housing comparisons in a cloud PostgreSQL database.

---

## Key Features

- **6-Dimension Weighted Scoring Engine:** Dynamically adjust preference weights across six urban livability metrics to generate real-time neighborhood rankings:
  1. **Transit Access**
  2. **Park & Green Space**
  3. **Acoustic & Noise Profile**
  4. **Walkability**
  5. **Cultural Circle**
  6. **Life-Stage Fit**
- **Side-by-Side Scenario Comparisons:** Compare multiple neighborhoods or condo locations against custom lifestyle profiles.
- **Cloud Persistence with Supabase:** Save, reload, and manage custom weight profiles and housing comparisons backed by PostgreSQL.

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite
- **Backend & Database:** Supabase
- **Package Manager / Tooling:** Bun, Google AI Studio

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+) or [Bun](https://bun.sh/)
- A [Supabase](https://supabase.com/) project

### 1. Clone the Repository
```bash
git clone [https://github.com/clairezhou-ca/Condo-Master.git](https://github.com/clairezhou-ca/Condo-Master.git)
cd Condo-Master
