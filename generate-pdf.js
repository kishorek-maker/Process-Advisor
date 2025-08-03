const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

async function generatePDF() {
    try {
        console.log('Starting PDF generation...');
        
        // Launch browser
        const browser = await puppeteer.launch({
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });
        
        const page = await browser.newPage();
        
        // Read HTML file
        const htmlPath = path.join(__dirname, 'SAP-Process-Advisor-Documentation.html');
        const htmlContent = fs.readFileSync(htmlPath, 'utf8');
        
        // Set content
        await page.setContent(htmlContent, {
            waitUntil: 'networkidle0'
        });
        
        // Generate PDF
        const pdfPath = path.join(__dirname, 'SAP-Process-Advisor-Complete-Documentation.pdf');
        
        await page.pdf({
            path: pdfPath,
            format: 'A4',
            printBackground: true,
            margin: {
                top: '1in',
                right: '0.75in',
                bottom: '1in',
                left: '0.75in'
            },
            displayHeaderFooter: true,
            headerTemplate: `
                <div style="font-size: 10px; width: 100%; text-align: center; color: #666;">
                    SAP Process Advisor - Enterprise AI Chatbot Documentation
                </div>
            `,
            footerTemplate: `
                <div style="font-size: 10px; width: 100%; text-align: center; color: #666;">
                    Page <span class="pageNumber"></span> of <span class="totalPages"></span>
                </div>
            `
        });
        
        await browser.close();
        
        console.log(`PDF generated successfully: ${pdfPath}`);
        console.log(`File size: ${(fs.statSync(pdfPath).size / 1024 / 1024).toFixed(2)} MB`);
        
    } catch (error) {
        console.error('Error generating PDF:', error);
    }
}

// Alternative method using HTML to PDF conversion
async function generatePDFAlternative() {
    try {
        console.log('Generating PDF using alternative method...');
        
        const htmlPath = path.join(__dirname, 'SAP-Process-Advisor-Documentation.html');
        const outputPath = path.join(__dirname, 'SAP-Process-Advisor-Documentation.pdf');
        
        // Simple HTML to PDF conversion
        const { exec } = require('child_process');
        
        // Try using wkhtmltopdf if available
        exec(`wkhtmltopdf --page-size A4 --margin-top 1in --margin-bottom 1in --margin-left 0.75in --margin-right 0.75in "${htmlPath}" "${outputPath}"`, (error, stdout, stderr) => {
            if (error) {
                console.log('wkhtmltopdf not available, trying browser print...');
                generatePDF();
            } else {
                console.log('PDF generated using wkhtmltopdf:', outputPath);
            }
        });
        
    } catch (error) {
        console.error('Error in alternative PDF generation:', error);
        generatePDF();
    }
}

// Check if puppeteer is available, otherwise use alternative
try {
    require('puppeteer');
    generatePDF();
} catch (error) {
    console.log('Puppeteer not available, using alternative method...');
    generatePDFAlternative();
}

module.exports = { generatePDF, generatePDFAlternative };
