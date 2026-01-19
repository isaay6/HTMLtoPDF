# HTML to PDF Converter

A web tool that converts pasted HTML documents into downloadable PDFs.

## Quick Start (Local)

```bash
npm install
npm start
# Open http://localhost:3000
```

## Usage

1. Open the web interface
2. Paste your HTML document into the textarea
3. Optionally set a custom filename (default: `perplexity.pdf`)
4. Click **Download PDF**

## Features

- Converts full HTML documents to PDF
- A4 format with 12mm margins
- Preserves background colors and images
- 20-second generation timeout
- 1MB HTML size limit

## Deploy to Render.com

1. Push this repo to GitHub
2. Go to [render.com](https://render.com) and sign up
3. Click **New** → **Web Service**
4. Connect your GitHub repo
5. Settings:
   - **Environment**: Docker
   - **Instance Type**: Free
6. Click **Create Web Service**

The app will be live at `https://your-app.onrender.com`

> **Note**: Free tier apps sleep after 15 min of inactivity. First request may take ~30s.

## API

### `POST /api/pdf`

```json
{ "html": "<html>...</html>", "filename": "output.pdf" }
```

### `GET /health`

Returns `{ "status": "ok" }`

## Tech Stack

- Node.js + Express
- Puppeteer (Chromium-based PDF rendering)
- Docker for cloud deployment
