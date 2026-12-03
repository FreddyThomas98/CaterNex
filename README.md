# CaterNex — Catering & Banquet Operating System

Multi-tenant cloud platform for catering businesses, banquet halls, and event teams. Mobile-first UI for building live client proposals, organizing customizable Menu Groups, tracking cutlery & tableware, costing recipes, and generating automated raw-material purchase lists.

## Key Capabilities
- **Mobile-First Minimal UI**: Designed for phones and tablets with bottom navigation, slide-over drawer, mobile card lists, and a floating quotation summary sheet.
- **Customizable Menu Groups**: Create reusable dish bundles (e.g., *Kerala Sadhya*, *Biriyani*, *North Indian*) with auto-sum or fixed bundle pricing, add them to quotations in one tap, and customize dishes per event.
- **Live Quotation & PDF Proposal Engine**: Dynamic guest scaling, `%` or `₹` discounts, cutlery allocation, instant preview, and server-side ReportLab PDF downloads.
- **Recipes, Costing & Automated Procurement**: Ingredient master catalog, batch yield formulas, margin analytics, and one-click grocery purchase lists per event.
- **Multi-Tenant White-Label SaaS**: Super Admin portal to onboard and isolate multiple catering brands with custom logos, prefixes, and staff accounts.

## Local Development

### Backend
```bash
cd backend/app
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Cloud Deployment (Render)
Includes a multi-stage `Dockerfile` and `render.yaml` configured for `caternex`.
