const express = require('express');
const puppeteer = require('puppeteer');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_HTML_SIZE = 1024 * 1024; // 1MB
const PDF_TIMEOUT = 20000; // 20 seconds

let browser = null;

// Middleware
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Sanitize filename to prevent path traversal
function sanitizeFilename(filename) {
  if (!filename) return 'perplexity.pdf';

  // Remove path separators and null bytes
  let safe = filename.replace(/[\/\\:\*\?"<>\|]/g, '_');
  safe = safe.replace(/\x00/g, '');

  // Ensure .pdf extension
  if (!safe.toLowerCase().endsWith('.pdf')) {
    safe += '.pdf';
  }

  // Limit length
  if (safe.length > 100) {
    safe = safe.substring(0, 96) + '.pdf';
  }

  return safe;
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// PDF generation endpoint
app.post('/api/pdf', async (req, res) => {
  const { html, filename } = req.body;

  // Validate HTML
  if (!html || typeof html !== 'string') {
    return res.status(400).json({ error: 'HTML content is required' });
  }

  if (html.length > MAX_HTML_SIZE) {
    return res.status(400).json({ error: 'HTML content exceeds maximum size (1MB)' });
  }

  const safeFilename = sanitizeFilename(filename);
  let page = null;

  console.log(`[PDF] Starting generation: ${safeFilename} (${html.length} bytes)`);

  try {
    // Create a new page for this request
    page = await browser.newPage();

    // Block external network requests to prevent hanging
    await page.setRequestInterception(true);
    page.on('request', (request) => {
      const url = request.url();
      // Allow data URLs and local resources, block everything else
      if (url.startsWith('data:') || url.startsWith('about:')) {
        request.continue();
      } else {
        // Block external requests
        request.abort('blockedbyclient');
      }
    });

    // Set content - use domcontentloaded instead of load to avoid waiting for external resources
    await Promise.race([
      page.setContent(html, { waitUntil: 'domcontentloaded' }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Page load timeout')), PDF_TIMEOUT)
      )
    ]);

    console.log(`[PDF] Content loaded, generating PDF...`);

    // Generate PDF
    const pdfBuffer = await Promise.race([
      page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '12mm',
          right: '12mm',
          bottom: '12mm',
          left: '12mm'
        },
        preferCSSPageSize: true
      }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('PDF generation timeout')), PDF_TIMEOUT)
      )
    ]);

    console.log(`[PDF] Generated successfully: ${pdfBuffer.length} bytes`);

    // Set headers and send PDF
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${safeFilename}"`,
      'Content-Length': pdfBuffer.length
    });

    res.send(pdfBuffer);

  } catch (error) {
    console.error('[PDF] Generation error:', error.message);
    res.status(500).json({ error: 'Failed to generate PDF: ' + error.message });
  } finally {
    // Always close the page
    if (page) {
      await page.close().catch(() => { });
    }
  }
});

// Initialize browser and start server
async function startServer() {
  try {
    console.log('Launching Puppeteer browser...');

    const launchOptions = {
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu'
      ]
    };

    // Use system Chromium if specified (for Docker/Render)
    if (process.env.PUPPETEER_EXECUTABLE_PATH) {
      launchOptions.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
    }

    browser = await puppeteer.launch(launchOptions);

    console.log('Browser launched successfully');

    app.listen(PORT, () => {
      console.log(`\n✓ Server running at http://localhost:${PORT}`);
      console.log('  Ready to convert HTML to PDF\n');
    });

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down...');
  if (browser) {
    await browser.close();
  }
  process.exit(0);
});

process.on('SIGTERM', async () => {
  if (browser) {
    await browser.close();
  }
  process.exit(0);
});

startServer();
