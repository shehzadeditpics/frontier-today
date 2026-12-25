FRONTIER TODAY - Pakistan & KPK news portal
===========================================
Open index.html in a browser (or host the folder on GitHub Pages).

Structure
---------
Frontier-today/
  index.html
  css/style.css
  js/app.js
  js/news.js
  README.txt
  assets/
    logo/         frontier-today-logo.png, frontier-today-white.png, frontier-today-icon.png
    banners/      hero-news.jpg, secondary-news.jpg, editorial-banner.jpg, breaking-news.jpg
    icons/        kpk, pakistan, breaking, districts, politics, weather, local, opinion, education, sports (.png)
    placeholders/ news-placeholder.jpg, kpk-placeholder.jpg, pakistan-placeholder.jpg,
                  video-placeholder.jpg, author-placeholder.png

Notes
-----
- Missing images never show a broken icon: story image -> category placeholder -> news placeholder -> built-in SVG. A missing logo becomes a text wordmark; a missing icon is hidden.
- News stories are stored in js/news.js and loaded before js/app.js. Replace/update this file to publish new stories.
- Weather is static sample text. Connect a weather API for live data.
- Light header uses the logo; dark footer uses the white logo; icon is the favicon.
