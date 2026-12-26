# Lost Maniac

The redesigned Lost Maniac store, laid out on the GetLayers "Kade" template.

## Run it

    pipenv install
    pipenv shell
    python server.py

Then open http://127.0.0.1:5000

## Where things are

- `flask_app/templates/index.html` is the page.
- `flask_app/static/style.css` holds the look, `app.js` the behavior.
- `flask_app/static/data.js` lists the products, prices, sizes and Shopify variant ids, copied from lostmaniac.com on 26 Dec 2026.
- `flask_app/static/img/` holds the product cut-outs and the train video.

## Pages

- `/` is the intro page (`templates/intro.html`, `static/intro.css`, `static/intro.js`). It is built on the GetLayers template Laocoön, with the Lost Maniac logo extruded in 3D in place of the statue. three.js and Lenis are served from `static/vendor/`.
- The intro's **Ask C2** button opens a chat assistant (`static/chat.js`). It answers from the catalogue in `static/data.js` by keyword matching, in the browser, with no outside service.
- `/shop` is the store (`templates/index.html`).

## Hosting

Render runs this as a free web service: it installs `requirements.txt` and starts `gunicorn server:app`. Keep `requirements.txt` in step with the `Pipfile`.

Checkout sends the bag to the cart on www.lostmaniac.com. The email sign-up does not send anything yet.
