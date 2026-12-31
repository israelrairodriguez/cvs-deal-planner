# CVS Deal Planner

Upload the CVS weekly ad, ExtraBucks and a cash limit, and get three ways to shop.

## Project layout

```
index.html          the page
css/style.css       colors and layout

js/helpers.js       small shared functions
js/saved-deals.js   sample deals and saving

Working out the best way to shop
js/deals.js         math for one deal
js/basket.js        transactions, coupons and ExtraBucks
js/optimizer.js     picks the three best options

What you see
js/deal-table.js    the editable deal list
js/results.js       your options and the top deals
js/app.js           startup, buttons and file picking

Reading the ad
js/prompt.js        instructions for the AI
js/page-images.js   turns the PDF into pictures
js/gemini.js        talks to Google's Gemini
js/check.js         double-checks the AI and flags deals to verify
js/ad-store.js      keeps the ad PDF for pictures
js/card-shot.js     cuts a deal's card out of the PDF
js/review.js        shows a flagged deal's card
js/progress.js      remembers what has been read
js/read-ad.js       runs the whole read
```

## Run it

Open `index.html` in a browser. You need an internet connection for the PDF library.

## Reading ads

Inside a Claude artifact the page reads ads with Claude. Anywhere else it asks for a free
Gemini API key, saved only in your browser. Never put a key in the code or on GitHub.
To host it, turn on GitHub Pages in the repository settings.
