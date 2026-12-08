# El juego de las 11 decisiones

Standalone Spanish frontend for one shared tablet/laptop, plus a Cloudflare Worker that securely calls the OpenAI API to create a written painting concept and an original visual reference from all 11 answers.

## Architecture

- GitHub Pages hosts `index.html` and `config.js`.
- Cloudflare Worker hosts the private `/generate` endpoint.
- The OpenAI API key is stored as a Worker secret. **Never put it in `config.js`, HTML, or GitHub Pages.**
- The workshop code is also stored as a Worker secret and entered once on the shared device.

## 1. Deploy the frontend to GitHub Pages

1. Create a GitHub repository, e.g. `art-of-11-decisions`.
2. Upload `index.html` and `config.js` to the repository root.
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
5. Your site will be at `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

## 2. Deploy the private GPT endpoint to Cloudflare Workers

1. Create a Cloudflare account and install Node.js, then install Wrangler: `npm install -g wrangler`.
2. From this project folder run `npx wrangler login`.
3. Edit `wrangler.toml`: set `ALLOWED_ORIGINS` to the **origin only** of your GitHub Pages site, e.g. `https://YOUR-USERNAME.github.io` (no repository path, no trailing slash).
4. Add secrets:
   - `npx wrangler secret put OPENAI_API_KEY` (paste your OpenAI API key when prompted)
   - `npx wrangler secret put WORKSHOP_CODE` (choose a private code for the workshop)
5. Deploy: `npx wrangler deploy`.
6. Copy the Worker URL shown by Wrangler, e.g. `https://art-of-11-decisions-api.YOUR-SUBDOMAIN.workers.dev`.

## 3. Connect the frontend to the Worker

Edit `config.js` and set:

```js
window.ART11_API_URL = 'https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev';
```

Commit and push `config.js` to GitHub. GitHub Pages will redeploy automatically.

## 4. Test

1. Open the GitHub Pages URL.
2. Complete all 11 questions and review the choices.
3. Select **Crear inspiración**.
4. Enter the workshop code you set as `WORKSHOP_CODE`.
5. GPT creates a Spanish concept and a custom landscape-format image. The API key never reaches the browser.

## Notes on cost and privacy

- Text and image generation use your OpenAI API account and may incur charges. The image generation request is a separate API call. Check your API billing and usage limits before the workshop.
- The Worker checks the GitHub Pages origin and workshop code, but this is a lightweight access gate, not a full user-authentication system. Do not publish the workshop code publicly.
- The app saves the 11 choices in the browser's local storage on the shared device. Starting a new group clears those saved answers.
- If image generation fails, the app keeps the locally generated concept and displays an error so the workshop can continue.

## OpenAI API

The Worker uses the Responses API for structured Spanish art direction and the Images API for the final reference image. See the official [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create) and [Images API](https://developers.openai.com/api/reference/resources/images/methods/generate) references.
