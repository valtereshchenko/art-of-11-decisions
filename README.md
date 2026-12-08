# El juego de las 11 decisiones

Spanish interactive painting workshop game for one shared tablet or laptop.

## Architecture
- GitHub Pages publishes `index.html` and `config.js`.
- Cloudflare Worker exposes the protected `/generate` API.
- The Worker uses OpenAI Responses API for a structured art concept based on all 11 exact choices, then GPT Image for an original reference image.
- API keys and workshop code are Cloudflare Worker secrets, never browser code.

## GitHub Pages
1. This repository is currently private. GitHub Free requires public repositories for Pages; eligible paid plans can publish from private repositories. Pages sites are public by default unless an eligible Enterprise private-publishing configuration is used.
2. Open **Settings → Pages** and choose **GitHub Actions** as the source.
3. This repository includes `.github/workflows/pages.yml`; pushes to `main` deploy the frontend.
4. Project URL: `https://valtereshchenko.github.io/art-of-11-decisions/`.

## Cloudflare Worker
1. Install Node.js and Wrangler: `npm install -g wrangler`.
2. Run `npx wrangler login`.
3. `wrangler.toml` is configured with the GitHub Pages origin `https://valtereshchenko.github.io`.
4. Add secrets: `npx wrangler secret put OPENAI_API_KEY` and `npx wrangler secret put WORKSHOP_CODE`.
5. Deploy: `npx wrangler deploy`.
6. Copy the Worker URL into `config.js` and commit the file.

## Test
1. Open the Pages URL.
2. Complete and review all 11 choices.
3. Choose **Crear inspiración** and enter the workshop code.
4. The Worker returns the Spanish artistic concept and a generated painting image.

## Cost and security
- OpenAI text and image generation incur API usage charges.
- Never commit the OpenAI API key to GitHub or browser code.
- Workshop code is a basic shared-device gate, not individual account authentication.
- Answers are stored in local storage on the shared device; use **Empezar un nuevo grupo** to clear them.
- If image generation fails, the text concept remains available and an error is shown.
