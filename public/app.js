document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('pdfForm');
    const htmlInput = document.getElementById('htmlInput');
    const filenameInput = document.getElementById('filenameInput');
    const downloadBtn = document.getElementById('downloadBtn');
    const status = document.getElementById('status');

    function showStatus(message, type) {
        status.textContent = message;
        status.className = `status show ${type}`;

        // Auto-hide success messages after 5 seconds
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
        const filename = filenameInput.value.trim() || 'perplexity.pdf';

        if (!html) {
            showStatus('Please paste HTML content first.', 'error');
            htmlInput.focus();
            return;
        }

        setLoading(true);

        try {
            const response = await fetch('/api/pdf', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ html, filename })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `Server error: ${response.status}`);
            }

            // Get the filename from Content-Disposition header or use provided
            const contentDisposition = response.headers.get('Content-Disposition');
            let downloadFilename = filename;
            if (contentDisposition) {
                const match = contentDisposition.match(/filename="(.+)"/);
                if (match) {
                    downloadFilename = match[1];
                }
            }

            // Create blob and trigger download
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = downloadFilename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            showStatus(`✓ Downloaded: ${downloadFilename}`, 'success');

        } catch (error) {
            console.error('PDF generation failed:', error);
            showStatus(error.message || 'Failed to generate PDF. Please try again.', 'error');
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
