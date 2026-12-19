# 🪐 ORBIT · Universe Lab

**Explore. Investigate. Discover.**
A personal astronomy and astrophysics lab that runs entirely in the browser. Fly through the Solar System, launch satellites, explore real NASA exoplanets, weigh black holes, and run your own research, with data that refreshes itself every day.

[فارسی](#-فارسی) · [Features](#-features) · [Run it](#-run-it-locally) · [Deploy for free](#-deploy-for-free-github-pages) · [Auto-updating data](#-auto-updating-data)

---

## ✨ Features

| Section | What it does |
|---|---|
| **Mission Control** | A dashboard with a live Earth hero, Earth's key figures, exoplanet charts by discovery method and size, space milestones, NASA's Astronomy Picture of the Day, and the next Moon phases. An ask bar jumps straight to a planet or object. |
| **Lab: Solar System 3D** | The Sun and eight planets on real Keplerian orbits, with time speed, log or true distance scale, and planet cards. |
| **Lab: Orbital Mechanics** | Launch a satellite and watch circular, elliptical, escape and slingshot orbits, with live energy, eccentricity and period readouts. |
| **Lab: Exoplanet Explorer** | Search and filter the nearest NASA exoplanets, see their habitable zone, and simulate a transit light curve. |
| **Lab: Black Hole Lab** | Event horizon, photon sphere and spaghettification for any mass, from stellar black holes to M87*. |
| **Lab: Sky Tonight** | What's up in the night sky and the Moon's phase, computed on your device. |
| **Discover** | 24 famous objects (stars, galaxies, nebulae, exoplanets, black holes, Solar System) with search and category filters. |
| **Research Studio** | Build a project (question, hypothesis, method, observations, results), upload a CSV or use NASA data, chart it, fit a line, and export an HTML or Markdown report. |
| **Observatory** | A gallery of published projects with search, status filter, sorting and comments, plus projects shared with you by link or file. |
| **Learn** | Three paths (beginner, intermediate, advanced), 12 lessons, 3 quizzes and a 25-term glossary, with saved progress. |

Every number is labelled: **cyan** = real data, **violet** = simulated, **amber** = artistic.

---

## 🚀 Run it locally

No build step, no dependencies. Either:

- double-click `index.html`, or
- serve the folder for the full experience (live data files load only over HTTP):

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

---

## 🌐 Deploy for free (GitHub Pages)

1. Create a **public** repository on GitHub and upload everything in this folder, including the hidden `.github` folder.
2. **Settings → Pages → Build and deployment**: set Source to *GitHub Actions*.
3. **Settings → Actions → General → Workflow permissions**: choose *Read and write permissions*.
4. *(Recommended)* Get a free key at [api.nasa.gov](https://api.nasa.gov) and add it under **Settings → Secrets and variables → Actions** as `NASA_API_KEY`.
5. Open **Actions → Update ORBIT data → Run workflow** once to check it works.

Your site will be live at `https://<your-username>.github.io/<repo-name>/`.

---

## 🔄 Auto-updating data

`.github/workflows/update-data.yml` runs `scripts/update_data.py` every day at 03:17 UTC. It:

- downloads the **1,000 nearest exoplanets** from the NASA Exoplanet Archive into `data/exoplanets.json`,
- saves **today's Astronomy Picture of the Day** into `data/apod.json`,
- commits the files when something changed and republishes the site.

The same workflow also republishes the site whenever you push a change to `main`.

If NASA is unreachable on a given day, the last good files stay in place. When the site is opened offline, it falls back to a built-in copy of 300 exoplanets, so nothing ever breaks.

---

## 💾 Your data

There is no server and no sign-in. Projects, Observatory comments and lesson progress are stored in your browser. Use **Export all (JSON)** in the Research Studio to back them up or move them, and **Share link** or a `.orbit.json` file to send a project to someone else.

---

## 🗂 Project structure

```
index.html              the whole app (views, layout, built-in data)
orbit-*.css             design system, theme and dashboard skin
orbit-core.js           router, settings, starfield, home view
orbit-solar.js          Solar System 3D
orbit-mech.js           orbital mechanics sandbox
orbit-exo.js            exoplanet explorer
orbit-bh.js             black hole lab
orbit-sky.js            sky tonight
orbit-discover.js       object catalog
orbit-studio.js         research studio and observatory
orbit-share.js          browser storage, sharing, import and export
orbit-learn.js          lessons, quizzes and glossary
orbit-live.js           live NASA data and Moon phases
orbit-dash.js           dashboard charts and ask bar
data/                   daily NASA data files
scripts/update_data.py  the daily updater
```

Built with plain HTML, CSS and JavaScript, [Three.js](https://threejs.org) and [Chart.js](https://www.chartjs.org).

## 📚 Data sources

- [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu), Planetary Systems Composite Parameters
- [NASA APOD API](https://api.nasa.gov)
- NASA planetary fact sheets (NSSDCA); NASA, ESA and Wikipedia summaries for the catalog

---

## 🇮🇷 فارسی

**ORBIT** یک آزمایشگاه نجوم شخصی است که کاملاً داخل مرورگر اجرا می‌شود: منظومه‌ی شمسی را سه‌بعدی ببین، ماهواره پرتاب کن، سیاره‌های فراخورشیدی واقعی ناسا را جستجو کن، سیاه‌چاله‌ها را وزن کن و پروژه‌ی پژوهشی خودت را بساز.

**بخش‌ها**
- **مرکز کنترل:** داشبورد با کره‌ی زمین، نمودار سیاره‌ها، عکس روز ناسا و فازهای ماه
- **آزمایشگاه:** منظومه‌ی شمسی سه‌بعدی، مکانیک مداری، کاوشگر فراخورشیدی، آزمایشگاه سیاه‌چاله، آسمان امشب
- **کشف کنید:** ۲۴ جرم معروف با جستجو و دسته‌بندی
- **استودیوی پژوهش:** ساخت پروژه، نمودار، خط برازش و خروجی گزارش
- **رصدخانه:** گالری پروژه‌ها با جستجو، فیلتر و کامنت
- **یادگیری:** ۱۲ درس، ۳ آزمون و واژه‌نامه

**به‌روزرسانی خودکار:** هر روز داده‌های ناسا خودکار تازه می‌شوند و نیازی به کاری از طرف تو نیست.

**انتشار رایگان:** پوشه را در یک مخزن عمومی گیت‌هاب بگذار، در تنظیمات Pages منبع را روی GitHub Actions بگذار و در تنظیمات Actions دسترسی نوشتن (Read and write) را فعال کن. سایت روی `https://<نام-کاربری>.github.io/<نام-مخزن>/` بالا می‌آید.

**اجرای محلی:** روی `index.html` دوبار کلیک کن، یا با `python3 -m http.server 8000` اجرا کن.
