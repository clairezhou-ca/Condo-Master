# LivabilityOS — Downtown Toronto Housing & Livability Quantifier

**LivabilityOS** is a multi-criteria decision analysis (MCDA) web application built to help renters and buyers evaluate Downtown Toronto neighborhoods using customizable quantitative weights. 

Built and shipped in 90 minutes at the **Supabase × Codex Community Builder Day (Toronto)**[cite: 3, 4].

🔗 **[Live Demo](https://livabilityos-1088781897988.us-west1.run.app)**

---

## Overview

Choosing where to live in Downtown Toronto requires balancing competing urban trade-offs—such as proximity to TTC subway/streetcar lines versus street noise, or high walkability versus access to green space. Standard real estate filters treat these factors as binary checkboxes rather than weighted preferences.

**LivabilityOS** solves this by scoring and ranking Downtown Toronto neighborhoods across **six core livability dimensions**, persisting user-defined weight profiles and side-by-side housing comparisons in a cloud PostgreSQL database[cite: 4].

---

## Key Features

- **6-Dimension Weighted Scoring Engine:** Dynamically adjust preference weights across six urban livability metrics to generate real-time neighborhood rankings[cite: 4]:
  1. **Transit Access** (TTC subway, streetcar, and GO connectivity)
  2. **Park & Green Space** (proximity to parks, waterfront trails, and canopy cover)
  3. **Acoustic & Noise Profile** (street traffic, nightlife density, and ambient quietness)
  4. **Walkability** (daily errands, groceries, and pedestrian infrastructure)
  5. **Cultural Circle** (arts, dining, community hubs, and neighborhood character)
  6. **Life-Stage Fit** (alignment with student, young professional, or family priorities)
- **Side-by-Side Scenario Comparisons:** Compare multiple neighborhoods or condo locations against custom lifestyle profiles[cite: 4].
- **Cloud Persistence with Supabase:** Save, reload, and manage custom weight profiles and housing comparisons backed by PostgreSQL[cite: 4].

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite
- **Backend & Database:** Supabase (`@supabase/supabase-js`, PostgreSQL, Row-Level Security)[cite: 4]
- **Package Manager / Tooling:** Bun, Google AI Studio[cite: 8]

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+) or [Bun](https://bun.sh/)[cite: 8]
- A [Supabase](https://supabase.com/) project[cite: 3]

### 1. Clone the Repository
```bash
git clone [https://github.com/clairezhou-ca/Condo-Master.git](https://github.com/clairezhou-ca/Condo-Master.git)
cd Condo-Master
