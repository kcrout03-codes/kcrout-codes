# Personal website

A simple, fast personal site for showcasing digital projects and templates, with a contact page. Plain HTML, CSS and JavaScript: no build step.

## Pages
- `index.html`: home, with recent projects and templates
- `projects.html`: every project, with filters and search
- `templates.html`: every template, filtered by format (Notion, Sheets, Canva…)
- `contact.html`: contact form, email and social links

## Updating content
Edit **`assets/data.js`**. That's the only file you need to touch to:
- change your name, tagline, email and social links (`SITE`)
- add, remove or edit projects (`PROJECTS`)
- add, remove or edit templates (`TEMPLATES`)

Each entry's `color` sets its card colour, and `link` is where its button goes.

## Making the contact form deliver to your inbox
1. Create a free form at https://formspree.io and copy its endpoint (looks like `https://formspree.io/f/abcd1234`).
2. Paste it into `formEndpoint` in `assets/data.js`.

Until you do, the form opens the visitor's email app with the message pre-filled.

## Publishing on GitHub Pages
1. Push these files to the `main` branch of the repository.
2. On GitHub, go to **Settings → Pages**, set *Source* to **Deploy from a branch**, pick `main` and `/ (root)`, and save.
3. After a minute or so the site is live at `https://<your-username>.github.io/personal-website/`.

## Previewing locally
Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.
