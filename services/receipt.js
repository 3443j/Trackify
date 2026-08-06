const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class ReceiptPrinter {
  constructor() {
    this.tempDir = path.join(require('os').tmpdir(), 'pos_receipts');
    
    // Ensure temp directory exists
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  async generateReceipt(sale, isReprint = false) {
    return new Promise((resolve, reject) => {
      try {
        const fileName = `receipt_${sale.id}_${Date.now()}.pdf`;
        const filePath = path.join(this.tempDir, fileName);
        
        // Create PDF - standard receipt size (80mm thermal printer)
        const doc = new PDFDocument({
          size: [80 * 2.83, 200 * 2.83], // 80mm width, variable height
          margins: { top: 10, bottom: 10, left: 5, right: 5 }
        });

        const stream = fs.createWriteStream(filePath);
        doc.pipe(stream);

        // Store settings (would come from database in production)
        const storeName = 'My Store';
        const storeAddress = '123 Main Street\nCity, State 12345';
        const storePhone = '(555) 123-4567';
        const taxRate = 0;
        const currencySymbol = '$';

        // Header
        doc.fontSize(14).font('Helvetica-Bold').text(storeName, { align: 'center' });
        doc.fontSize(8).font('Helvetica').text(storeAddress, { align: 'center' });
        doc.text(storePhone, { align: 'center' });
        doc.moveDown(0.5);
        
        // Receipt info
        doc.fontSize(9).text(`Receipt #: ${sale.invoice_number}`);
        doc.text(`Date: ${new Date(sale.created_at).toLocaleString()}`);
        doc.text(`Cashier: ${sale.cashier_name || sale.cashier_full_name || 'N/A'}`);
        
        if (sale.customer_name) {
          doc.text(`Customer: ${sale.customer_name}`);
          if (sale.customer_phone) {
            doc.text(`Phone: ${sale.customer_phone}`);
          }
        }
        
        doc.moveDown(0.3);
        doc.moveTo(5, doc.y).lineTo(220, doc.y).stroke();
        doc.moveDown(0.3);

        // Items header
        doc.fontSize(8).font('Helvetica-Bold');
        doc.text('Item', 5, doc.y, { width: 100, align: 'left' });
        doc.text('Qty', 105, doc.y, { width: 30, align: 'right' });
        doc.text('Price', 135, doc.y, { width: 40, align: 'right' });
        doc.text('Total', 175, doc.y, { width: 40, align: 'right' });
        doc.moveDown(0.3);
        
        doc.moveTo(5, doc.y).lineTo(220, doc.y).stroke();
        doc.moveDown(0.2);

        // Items
        doc.font('Helvetica');
        let yPosition = doc.y;
        
        if (sale.items && sale.items.length > 0) {
          sale.items.forEach(item => {
            const itemName = item.product_name.substring(0, 20);
            const unitPrice = `${currencySymbol}${item.unit_price.toFixed(2)}`;
            const totalPrice = `${currencySymbol}${item.total_price.toFixed(2)}`;
            
            doc.fontSize(7).text(itemName, 5, yPosition, { width: 100, align: 'left' });
            doc.text(item.quantity.toString(), 105, yPosition, { width: 30, align: 'right' });
            doc.text(unitPrice, 135, yPosition, { width: 40, align: 'right' });
            doc.text(totalPrice, 175, yPosition, { width: 40, align: 'right' });
            
            yPosition += 12;
            
            // Check if we need a new page
            if (yPosition > 500) {
              doc.addPage();
              yPosition = 20;
            }
          });
        }

        doc.y = yPosition + 5;
        doc.moveTo(5, doc.y).lineTo(220, doc.y).stroke();
        doc.moveDown(0.3);

        // Totals
        doc.fontSize(8).font('Helvetica');
        doc.text('Subtotal:', 135, doc.y, { width: 40, align: 'right' });
        doc.text(`${currencySymbol}${sale.subtotal.toFixed(2)}`, 175, doc.y, { width: 40, align: 'right' });
        doc.moveDown(0.25);
        
        if (sale.tax > 0) {
          doc.text('Tax:', 135, doc.y, { width: 40, align: 'right' });
          doc.text(`${currencySymbol}${sale.tax.toFixed(2)}`, 175, doc.y, { width: 40, align: 'right' });
          doc.moveDown(0.25);
        }
        
        if (sale.discount > 0) {
          doc.text('Discount:', 135, doc.y, { width: 40, align: 'right' });
          doc.text(`-${currencySymbol}${sale.discount.toFixed(2)}`, 175, doc.y, { width: 40, align: 'right' });
          doc.moveDown(0.25);
        }
        
        doc.fontSize(9).font('Helvetica-Bold');
        doc.text('TOTAL:', 135, doc.y, { width: 40, align: 'right' });
        doc.text(`${currencySymbol}${sale.total.toFixed(2)}`, 175, doc.y, { width: 40, align: 'right' });
        doc.moveDown(0.4);

        // Payment info
        doc.fontSize(8).font('Helvetica');
        doc.text(`Payment Method: ${sale.payment_method.toUpperCase()}`, 5, doc.y);
        doc.moveDown(0.2);
        
        if (sale.amount_paid) {
          doc.text(`Amount Paid: ${currencySymbol}${sale.amount_paid.toFixed(2)}`, 5, doc.y);
          doc.moveDown(0.2);
          
          if (sale.change_due) {
            doc.text(`Change Due: ${currencySymbol}${sale.change_due.toFixed(2)}`, 5, doc.y);
            doc.moveDown(0.2);
          }
        }

        doc.moveDown(0.3);
        doc.moveTo(5, doc.y).lineTo(220, doc.y).stroke();
        doc.moveDown(0.3);

        // Footer
        doc.fontSize(7).font('Helvetica-Oblique');
        doc.text('Thank you for your business!', { align: 'center' });
        doc.moveDown(0.2);
        doc.text('Please keep this receipt for your records', { align: 'center' });
        
        if (isReprint) {
          doc.moveDown(0.3);
          doc.fontSize(7).font('Helvetica-Bold').text('*** DUPLICATE COPY ***', { align: 'center' });
        }

        // Barcode (simple representation)
        doc.moveDown(0.5);
        doc.fontSize(6).text(`*${sale.invoice_number}*`, { align: 'center' });

        // Finalize PDF
        doc.end();

        stream.on('finish', () => {
          resolve(filePath);
        });

        stream.on('error', (err) => {
          reject(err);
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  print(pdfPath) {
    // In a real application, this would send to a physical printer
    // For now, we'll just log it
    console.log(`Printing receipt: ${pdfPath}`);
    
    // Platform-specific printing could be implemented here
    // For example, using node-printer or similar libraries
    return true;
  }

  async generateInvoice(sale) {
    return new Promise((resolve, reject) => {
      try {
        const fileName = `invoice_${sale.invoice_number}_${Date.now()}.pdf`;
        const filePath = path.join(this.tempDir, fileName);
        
        // Create PDF - A4 size for invoices
        const doc = new PDFDocument({
          size: 'A4',
          margins: { top: 50, bottom: 50, left: 50, right: 50 }
        });

        const stream = fs.createWriteStream(filePath);
        doc.pipe(stream);

        // Header with store info
        doc.fontSize(20).font('Helvetica-Bold').text('INVOICE', { align: 'right' });
        doc.moveDown(1);
        
        doc.fontSize(12).font('Helvetica-Bold').text('My Store');
        doc.fontSize(10).font('Helvetica').text('123 Main Street');
        doc.text('City, State 12345');
        doc.text('Phone: (555) 123-4567');
        doc.text('Email: info@mystore.com');
        doc.moveDown(2);

        // Invoice details
        doc.fontSize(10).font('Helvetica-Bold').text('Invoice Details:', { underline: true });
        doc.font('Helvetica');
        doc.text(`Invoice Number: ${sale.invoice_number}`);
        doc.text(`Date: ${new Date(sale.created_at).toLocaleDateString()}`);
        
        if (sale.customer_name) {
          doc.moveDown(1);
          doc.font('Helvetica-Bold').text('Bill To:', { underline: true });
          doc.font('Helvetica');
          doc.text(sale.customer_name);
          if (sale.customer_address) {
            doc.text(sale.customer_address);
          }
          if (sale.customer_phone) {
            doc.text(`Phone: ${sale.customer_phone}`);
          }
          if (sale.customer_email) {
            doc.text(`Email: ${sale.customer_email}`);
          }
        }

        doc.moveDown(2);

        // Items table header
        const tableTop = doc.y;
        doc.font('Helvetica-Bold');
        doc.text('Description', 50, tableTop, { width: 250, align: 'left' });
        doc.text('Quantity', 300, tableTop, { width: 80, align: 'center' });
        doc.text('Unit Price', 380, tableTop, { width: 80, align: 'right' });
        doc.text('Total', 460, tableTop, { width: 80, align: 'right' });
        
        doc.moveTo(50, tableTop + 15).lineTo(540, tableTop + 15).stroke();
        doc.moveDown(0.5);

        // Items
        doc.font('Helvetica');
        let y = doc.y;
        
        if (sale.items && sale.items.length > 0) {
          sale.items.forEach(item => {
            doc.text(item.product_name, 50, y, { width: 250, align: 'left' });
            doc.text(item.quantity.toString(), 300, y, { width: 80, align: 'center' });
            doc.text(`$${item.unit_price.toFixed(2)}`, 380, y, { width: 80, align: 'right' });
            doc.text(`$${item.total_price.toFixed(2)}`, 460, y, { width: 80, align: 'right' });
            y += 20;
          });
        }

        doc.moveTo(50, y).lineTo(540, y).stroke();
        y += 20;

        // Totals
        doc.font('Helvetica');
        doc.text('Subtotal:', 380, y, { width: 80, align: 'right' });
        doc.text(`$${sale.subtotal.toFixed(2)}`, 460, y, { width: 80, align: 'right' });
        y += 20;
        
        if (sale.tax > 0) {
          doc.text('Tax:', 380, y, { width: 80, align: 'right' });
          doc.text(`$${sale.tax.toFixed(2)}`, 460, y, { width: 80, align: 'right' });
          y += 20;
        }
        
        if (sale.discount > 0) {
          doc.text('Discount:', 380, y, { width: 80, align: 'right' });
          doc.text(`-$${sale.discount.toFixed(2)}`, 460, y, { width: 80, align: 'right' });
          y += 20;
        }
        
        doc.font('Helvetica-Bold');
        doc.fontSize(12);
        doc.text('TOTAL:', 380, y, { width: 80, align: 'right' });
        doc.text(`$${sale.total.toFixed(2)}`, 460, y, { width: 80, align: 'right' });
        y += 40;

        // Footer
        doc.fontSize(10).font('Helvetica').text('Payment Information:', 50, y);
        y += 15;
        doc.text(`Payment Method: ${sale.payment_method.toUpperCase()}`, 50, y);
        y += 15;
        
        if (sale.amount_paid) {
          doc.text(`Amount Paid: $${sale.amount_paid.toFixed(2)}`, 50, y);
          y += 15;
          
          if (sale.change_due) {
            doc.text(`Change Due: $${sale.change_due.toFixed(2)}`, 50, y);
            y += 15;
          }
        }

        y += 30;
        doc.fontSize(9).font('Helvetica-Oblique').text('Thank you for your business!', { align: 'center' });
        doc.text('Terms & Conditions apply. Please retain this invoice for your records.', { align: 'center' });

        // Finalize
        doc.end();

        stream.on('finish', () => {
          resolve(filePath);
        });

        stream.on('error', (err) => {
          reject(err);
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  cleanup(oldFiles = true) {
    if (oldFiles) {
      const files = fs.readdirSync(this.tempDir);
      const now = Date.now();
      const maxAge = 24 * 60 * 60 * 1000; // 24 hours

      files.forEach(file => {
        const filePath = path.join(this.tempDir, file);
        const stats = fs.statSync(filePath);
        
        if (now - stats.mtimeMs > maxAge) {
          fs.unlinkSync(filePath);
        }
      });
    }
  }
}

module.exports = ReceiptPrinter;
