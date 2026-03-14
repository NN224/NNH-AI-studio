# NNH AI Studio — Search Console & Launch Checklist

**الدومين:** https://nnh.ae  
**تاريخ:** March 14, 2026

---

## ✅ Pre-Launch (قبل الـ Deploy)

- [ ] Run `npm run build` — zero errors
- [ ] Fix critical issues from SEO-AUDIT-REPORT.md
- [ ] Create blog cover images (1200×630px) for all 5 posts
- [ ] Delete `public/robots.txt` (conflicts with `app/robots.ts`)
- [ ] Verify all pages load correctly in dev mode
- [ ] Test Arabic pages RTL rendering

---

## Step 1: Google Search Console Setup

- [ ] Go to https://search.google.com/search-console
- [ ] Click "Add Property"
- [ ] Choose "Domain" property type → Enter: `nnh.ae`
- [ ] Verify ownership via DNS TXT record:
  - Go to your domain registrar (e.g., Cloudflare, GoDaddy)
  - Add TXT record with the value Google provides
  - Wait 5-10 minutes for DNS propagation
  - Click "Verify" in Search Console

## Step 2: Submit Sitemap

- [ ] In Search Console → "Sitemaps" section
- [ ] Enter: `https://nnh.ae/sitemap.xml`
- [ ] Click "Submit"
- [ ] Wait 24-48 hours for Google to process
- [ ] Check back → should show "Success" status

---

## Step 3: Request Indexing for Key Pages

Go to URL Inspection tool in Search Console, paste each URL, click "Request Indexing":

**Priority 1 (Day 1):**

- [ ] https://nnh.ae
- [ ] https://nnh.ae/features
- [ ] https://nnh.ae/pricing
- [ ] https://nnh.ae/blog

**Priority 2 (Day 2):**

- [ ] https://nnh.ae/blog/what-is-google-business-profile
- [ ] https://nnh.ae/blog/how-to-respond-to-google-reviews
- [ ] https://nnh.ae/blog/local-seo-ranking-factors
- [ ] https://nnh.ae/blog/google-business-profile-optimization-guide
- [ ] https://nnh.ae/tools/gbp-audit

**Priority 3 (Day 3):**

- [ ] https://nnh.ae/compare/nnh-vs-localo
- [ ] https://nnh.ae/compare/nnh-vs-brightlocal
- [ ] https://nnh.ae/compare/nnh-vs-birdeye
- [ ] https://nnh.ae/alternatives/localo-alternative
- [ ] https://nnh.ae/alternatives/brightlocal-alternative
- [ ] https://nnh.ae/alternatives/birdeye-alternative

---

## Step 4: Bing Webmaster Tools

- [ ] Go to https://www.bing.com/webmasters
- [ ] Click "Import from Google Search Console" (easiest method)
- [ ] Authorize with Google account
- [ ] Sitemap will be imported automatically
- [ ] Verify it shows https://nnh.ae/sitemap.xml

---

## Step 5: Google Business Profile (for NNH AI Studio itself)

- [ ] Go to https://business.google.com
- [ ] Create listing for "NNH AI Studio"
- [ ] Category: "Software Company" or "Internet Marketing Service"
- [ ] Website: https://nnh.ae
- [ ] Email: support@nnh.ae
- [ ] Description: "AI-powered platform for Google Business Profile management, automated review responses, and local SEO optimization."
- [ ] Add logo and photos
- [ ] Verify the listing

---

## Step 6: Directory & Product Submissions

### SaaS Directories (Week 1)

- [ ] **Product Hunt** — https://www.producthunt.com — Create product page, plan launch day
- [ ] **G2** — https://www.g2.com — Create vendor profile, request early reviews
- [ ] **Capterra** — https://www.capterra.com — Submit product listing
- [ ] **SaaSHub** — https://www.saashub.com — Submit as Local SEO tool
- [ ] **AlternativeTo** — https://alternativeto.net — List as alternative to Localo, BrightLocal, Birdeye

### Developer Directories (Week 2)

- [ ] **dev.to** — Create organization + publish technical articles
- [ ] **Hashnode** — Mirror blog posts
- [ ] **GitHub** — Open-source a small utility (GBP category finder, review response generator)
- [ ] **HackerNews** — Share on Show HN when ready

### Local/Regional (Week 2)

- [ ] **Crunchbase** — Create company profile
- [ ] **AngelList** — List as SaaS startup
- [ ] **LinkedIn** — Company page

---

## Step 7: Social Media Setup

### Twitter/X

- [ ] Create @nnhaistudio account
- [ ] Bio: "AI-powered Local SEO & GBP management platform. Automate reviews, posts, and optimization. 🚀"
- [ ] Link: https://nnh.ae
- [ ] Post local SEO tips 3-5x per week
- [ ] Share every blog post

### LinkedIn

- [ ] Create company page: "NNH AI Studio"
- [ ] Publish articles (repurpose blog posts)
- [ ] Connect with local SEO community

### Facebook

- [ ] Create business page
- [ ] Link to website

---

## Step 8: Weekly Monitoring Routine

### Every Monday:

- [ ] Check Search Console → Coverage report for errors
- [ ] Check Search Console → Performance for new queries
- [ ] Check indexed page count: search `site:nnh.ae` in Google
- [ ] Check Core Web Vitals in Search Console

### Every Month:

- [ ] Publish 4+ new blog posts (3 EN + 1 AR)
- [ ] Check Search Console → Sitemaps for errors
- [ ] Review top performing pages and double down
- [ ] Check competitor rankings for target keywords
- [ ] Update existing content if outdated

---

## Step 9: KPI Tracking

| Metric                   | Now | 1 Month | 3 Months | 6 Months |
| ------------------------ | --- | ------- | -------- | -------- |
| Indexed pages            | ~1  | 15+     | 40+      | 80+      |
| Organic traffic/month    | ~0  | 100+    | 1000+    | 5000+    |
| Blog posts               | 5   | 9+      | 20+      | 40+      |
| Backlinks                | ~0  | 10+     | 30+      | 60+      |
| Keywords ranking top 100 | 0   | 15+     | 50+      | 150+     |
| Keywords ranking top 10  | 0   | 3+      | 15+      | 40+      |
| Domain Rating            | New | 5+      | 15+      | 25+      |

---

## Step 10: Structured Data Validation

After deployment, validate structured data:

- [ ] https://search.google.com/test/rich-results → Test homepage
- [ ] Test a blog post URL
- [ ] Test pricing page
- [ ] Test GBP audit tool page
- [ ] Fix any warnings or errors

---

**ملاحظة:** هاي الخطوات كلها يدوية — لازم تعملها بنفسك بعد الـ deploy. الـ SEO بياخد وقت — توقع تشوف نتائج أولية بعد 4-8 أسابيع، ونتائج حقيقية بعد 3-6 شهور.
