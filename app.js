document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('pdfForm');
    const htmlInput = document.getElementById('htmlInput');
    const filenameInput = document.getElementById('filenameInput');
    const downloadBtn = document.getElementById('downloadBtn');
    const status = document.getElementById('status');

    function showStatus(message, type) {
        status.textContent = message;
        status.className = `status show ${type}`;

        if (type === 'success') {
            setTimeout(() => {
                status.classList.remove('show');
            }, 5000);
        }
    }

    function hideStatus() {
        status.classList.remove('show');
    }

    function setLoading(loading) {
        downloadBtn.disabled = loading;
        downloadBtn.classList.toggle('loading', loading);
    }

    async function handleSubmit(e) {
        e.preventDefault();
        hideStatus();

        const html = htmlInput.value.trim();

        if (!html) {
            showStatus('Por favor, pega el contenido HTML primero.', 'error');
            htmlInput.focus();
            return;
        }

        setLoading(true);

        try {
            // Open a new window with the HTML content
            const printWindow = window.open('', '_blank', 'width=800,height=600');

            if (!printWindow) {
                throw new Error('Por favor, permite las ventanas emergentes para esta página');
            }

            // Write the HTML with print-optimized styles
            printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>PDF</title>
          <style>
            @media print {
              @page {
                size: A4;
                margin: 12mm;
              }
              body {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
            }
          </style>
        </head>
        <body>
          ${extractBodyContent(html)}
        </body>
        </html>
      `);
            printWindow.document.close();

            // Wait for resources to load
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Trigger print dialog
            printWindow.focus();
            printWindow.print();

            // Listen for print dialog close
            printWindow.onafterprint = () => {
                printWindow.close();
            };

            showStatus('✓ Usa "Guardar como PDF" en el diálogo de impresión', 'success');

        } catch (error) {
            console.error('Error:', error);
            showStatus(error.message || 'Error al generar el PDF', 'error');
        } finally {
            setLoading(false);
        }
    }

    // Extract body content from full HTML or use as-is
    function extractBodyContent(html) {
        // Check if it's a full HTML document
        const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        if (bodyMatch) {
            // Also extract head styles
            const headMatch = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
            const headContent = headMatch ? headMatch[1] : '';

            // Extract style and link tags from head
            const styleMatches = headContent.match(/<style[^>]*>[\s\S]*?<\/style>/gi) || [];
            const linkMatches = headContent.match(/<link[^>]*rel=["']stylesheet["'][^>]*>/gi) || [];

            return styleMatches.join('\n') + linkMatches.join('\n') + bodyMatch[1];
        }
        return html;
    }

    form.addEventListener('submit', handleSubmit);

    // Allow Ctrl+Enter to submit
    htmlInput.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            form.dispatchEvent(new Event('submit'));
        }
    });
});
