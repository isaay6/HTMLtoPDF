document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('pdfForm');
    const htmlInput = document.getElementById('htmlInput');
    const filenameInput = document.getElementById('filenameInput');
    const downloadBtn = document.getElementById('downloadBtn');
    const status = document.getElementById('status');
    const renderContainer = document.getElementById('renderContainer');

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

    function sanitizeFilename(filename) {
        if (!filename) return 'documento.pdf';
        let safe = filename.replace(/[\/\\:*?"<>|]/g, '_');
        if (!safe.toLowerCase().endsWith('.pdf')) {
            safe += '.pdf';
        }
        return safe;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        hideStatus();

        const html = htmlInput.value.trim();
        const filename = sanitizeFilename(filenameInput.value.trim());

        if (!html) {
            showStatus('Por favor, pega el contenido HTML primero.', 'error');
            htmlInput.focus();
            return;
        }

        setLoading(true);

        try {
            // Create an iframe to render the HTML properly
            const iframe = document.createElement('iframe');
            iframe.style.cssText = 'position:absolute;left:-9999px;width:210mm;height:297mm;border:none;';
            document.body.appendChild(iframe);

            // Write the HTML content to the iframe
            const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
            iframeDoc.open();
            iframeDoc.write(html);
            iframeDoc.close();

            // Wait for content to load
            await new Promise(resolve => setTimeout(resolve, 500));

            // Configure PDF options
            const opt = {
                margin: [12, 12, 12, 12],
                filename: filename,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: {
                    scale: 2,
                    useCORS: true,
                    logging: false,
                    letterRendering: true
                },
                jsPDF: {
                    unit: 'mm',
                    format: 'a4',
                    orientation: 'portrait'
                },
                pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
            };

            // Generate PDF from iframe content
            await html2pdf().set(opt).from(iframeDoc.body).save();

            // Cleanup
            document.body.removeChild(iframe);

            showStatus(`✓ Descargado: ${filename}`, 'success');

        } catch (error) {
            console.error('Error generando PDF:', error);
            showStatus('Error al generar el PDF: ' + error.message, 'error');
        } finally {
            setLoading(false);
        }
    }

    form.addEventListener('submit', handleSubmit);

    // Allow Ctrl+Enter to submit
    htmlInput.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            form.dispatchEvent(new Event('submit'));
        }
    });
});
