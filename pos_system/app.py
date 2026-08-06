"""
POS System - Main Application
Offline-capable Point of Sale system for shops, stores, and supermarkets
"""

from flask import Flask, render_template, request, jsonify, session, redirect, url_for, send_file
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta
import json
import os
import io
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
import hashlib

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-change-in-production'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///pos_system.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
login_manager = LoginManager(app)
login_manager.login_view = 'login'

# Database Models
class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), default='cashier')  # admin, cashier, manager
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    is_active = db.Column(db.Boolean, default=True)

class Customer(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120))
    phone = db.Column(db.String(20))
    address = db.Column(db.Text)
    loyalty_points = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    purchases = db.relationship('Sale', backref='customer', lazy=True)

class Category(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    products = db.relationship('Product', backref='category', lazy=True)

class Product(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    barcode = db.Column(db.String(100), unique=True)
    sku = db.Column(db.String(50), unique=True)
    price = db.Column(db.Float, nullable=False)
    cost = db.Column(db.Float, default=0.0)
    stock_quantity = db.Column(db.Integer, default=0)
    min_stock_level = db.Column(db.Integer, default=10)
    category_id = db.Column(db.Integer, db.ForeignKey('category.id'))
    description = db.Column(db.Text)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Sale(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    invoice_number = db.Column(db.String(50), unique=True, nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    customer_id = db.Column(db.Integer, db.ForeignKey('customer.id'))
    total_amount = db.Column(db.Float, nullable=False)
    discount = db.Column(db.Float, default=0.0)
    tax = db.Column(db.Float, default=0.0)
    payment_method = db.Column(db.String(20), default='cash')  # cash, card, mobile
    status = db.Column(db.String(20), default='completed')  # completed, held, returned
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    items = db.relationship('SaleItem', backref='sale', lazy=True)

class SaleItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    sale_id = db.Column(db.Integer, db.ForeignKey('sale.id'), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey('product.id'), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    price = db.Column(db.Float, nullable=False)
    discount = db.Column(db.Float, default=0.0)
    subtotal = db.Column(db.Float, nullable=False)
    product = db.relationship('Product')

class Return(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    return_number = db.Column(db.String(50), unique=True, nullable=False)
    sale_id = db.Column(db.Integer, db.ForeignKey('sale.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    customer_id = db.Column(db.Integer, db.ForeignKey('customer.id'))
    total_refund = db.Column(db.Float, nullable=False)
    reason = db.Column(db.Text)
    status = db.Column(db.String(20), default='processed')  # processed, pending
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    items = db.relationship('ReturnItem', backref='return_entry', lazy=True)
    sale = db.relationship('Sale')

class ReturnItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    return_id = db.Column(db.Integer, db.ForeignKey('return.id'), nullable=False)
    sale_item_id = db.Column(db.Integer, db.ForeignKey('sale_item.id'), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    refund_amount = db.Column(db.Float, nullable=False)
    sale_item = db.relationship('SaleItem')

class HeldSale(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    hold_number = db.Column(db.String(50), unique=True, nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    customer_id = db.Column(db.Integer, db.ForeignKey('customer.id'))
    items_data = db.Column(db.Text, nullable=False)  # JSON string
    total_amount = db.Column(db.Float, default=0.0)
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    user = db.relationship('User')

class AuditLog(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'))
    action = db.Column(db.String(100), nullable=False)
    entity_type = db.Column(db.String(50))  # sale, product, user, etc.
    entity_id = db.Column(db.Integer)
    details = db.Column(db.Text)
    ip_address = db.Column(db.String(45))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    user = db.relationship('User')

class CashSession(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    opening_balance = db.Column(db.Float, nullable=False)
    closing_balance = db.Column(db.Float)
    status = db.Column(db.String(20), default='open')  # open, closed
    opened_at = db.Column(db.DateTime, default=datetime.utcnow)
    closed_at = db.Column(db.DateTime)
    user = db.relationship('User')

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# Helper Functions
def generate_invoice_number():
    timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
    return f"INV-{timestamp}"

def generate_return_number():
    timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
    return f"RET-{timestamp}"

def generate_hold_number():
    timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
    return f"HOLD-{timestamp}"

def log_audit(action, entity_type=None, entity_id=None, details=None):
    if current_user.is_authenticated:
        audit = AuditLog(
            user_id=current_user.id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details=json.dumps(details) if details else None,
            ip_address=request.remote_addr
        )
        db.session.add(audit)
        db.session.commit()

# Routes
@app.route('/')
def index():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    return redirect(url_for('login'))

@app.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        user = User.query.filter_by(username=username).first()
        
        if user and check_password_hash(user.password_hash, password):
            if not user.is_active:
                return render_template('login.html', error='Account is deactivated')
            login_user(user)
            log_audit('login', 'user', user.id)
            next_page = request.args.get('next')
            return redirect(next_page or url_for('dashboard'))
        else:
            return render_template('login.html', error='Invalid credentials')
    
    return render_template('login.html')

@app.route('/signup', methods=['GET', 'POST'])
def signup():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    
    if request.method == 'POST':
        username = request.form.get('username')
        email = request.form.get('email')
        password = request.form.get('password')
        confirm_password = request.form.get('confirm_password')
        
        if password != confirm_password:
            return render_template('signup.html', error='Passwords do not match')
        
        if User.query.filter_by(username=username).first():
            return render_template('signup.html', error='Username already exists')
        
        if User.query.filter_by(email=email).first():
            return render_template('signup.html', error='Email already registered')
        
        user = User(
            username=username,
            email=email,
            password_hash=generate_password_hash(password),
            role='cashier'
        )
        db.session.add(user)
        db.session.commit()
        
        log_audit('user_signup', 'user', user.id, {'username': username})
        
        return redirect(url_for('login'))
    
    return render_template('signup.html')

@app.route('/logout')
@login_required
def logout():
    log_audit('logout', 'user', current_user.id)
    logout_user()
    return redirect(url_for('login'))

@app.route('/dashboard')
@login_required
def dashboard():
    # Get statistics
    today = datetime.now().date()
    today_sales = Sale.query.filter(
        db.func.date(Sale.created_at) == today,
        Sale.status == 'completed'
    ).all()
    
    total_sales_today = sum(sale.total_amount for sale in today_sales)
    total_transactions_today = len(today_sales)
    
    # Low stock products
    low_stock_products = Product.query.filter(
        Product.stock_quantity <= Product.min_stock_level,
        Product.is_active == True
    ).all()
    
    # Recent sales
    recent_sales = Sale.query.filter_by(status='completed').order_by(Sale.created_at.desc()).limit(10).all()
    
    return render_template('dashboard.html', 
                         total_sales_today=total_sales_today,
                         total_transactions_today=total_transactions_today,
                         low_stock_products=low_stock_products,
                         recent_sales=recent_sales)

@app.route('/pos')
@login_required
def pos():
    products = Product.query.filter_by(is_active=True).all()
    customers = Customer.query.all()
    categories = Category.query.all()
    return render_template('pos.html', products=products, customers=customers, categories=categories)

@app.route('/api/products')
@login_required
def get_products():
    search = request.args.get('search', '')
    category_id = request.args.get('category_id', type=int)
    
    query = Product.query.filter_by(is_active=True)
    
    if search:
        query = query.filter(
            db.or_(
                Product.name.ilike(f'%{search}%'),
                Product.barcode.ilike(f'%{search}%'),
                Product.sku.ilike(f'%{search}%')
            )
        )
    
    if category_id:
        query = query.filter_by(category_id=category_id)
    
    products = query.all()
    
    return jsonify([{
        'id': p.id,
        'name': p.name,
        'barcode': p.barcode,
        'sku': p.sku,
        'price': p.price,
        'stock_quantity': p.stock_quantity,
        'category': p.category.name if p.category else None
    } for p in products])

@app.route('/api/sale', methods=['POST'])
@login_required
def create_sale():
    data = request.get_json()
    
    try:
        # Generate invoice number
        invoice_number = generate_invoice_number()
        
        # Create sale
        sale = Sale(
            invoice_number=invoice_number,
            user_id=current_user.id,
            customer_id=data.get('customer_id'),
            total_amount=data['total_amount'],
            discount=data.get('discount', 0.0),
            tax=data.get('tax', 0.0),
            payment_method=data.get('payment_method', 'cash'),
            status='completed',
            notes=data.get('notes')
        )
        db.session.add(sale)
        db.session.flush()  # Get the sale ID
        
        # Create sale items and update stock
        for item_data in data['items']:
            product = Product.query.get(item_data['product_id'])
            if not product:
                raise Exception(f"Product {item_data['product_id']} not found")
            
            if product.stock_quantity < item_data['quantity']:
                raise Exception(f"Insufficient stock for {product.name}")
            
            sale_item = SaleItem(
                sale_id=sale.id,
                product_id=product.id,
                quantity=item_data['quantity'],
                price=item_data['price'],
                discount=item_data.get('discount', 0.0),
                subtotal=item_data['subtotal']
            )
            db.session.add(sale_item)
            
            # Update stock
            product.stock_quantity -= item_data['quantity']
            product.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        # Log audit
        log_audit('create_sale', 'sale', sale.id, {'invoice_number': invoice_number})
        
        # Update customer loyalty points
        if sale.customer_id:
            customer = Customer.query.get(sale.customer_id)
            if customer:
                points_earned = int(sale.total_amount / 10)  # 1 point per $10
                customer.loyalty_points += points_earned
                db.session.commit()
        
        return jsonify({'success': True, 'invoice_number': invoice_number, 'sale_id': sale.id})
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/hold-sale', methods=['POST'])
@login_required
def hold_sale():
    data = request.get_json()
    
    try:
        hold_number = generate_hold_number()
        
        held_sale = HeldSale(
            hold_number=hold_number,
            user_id=current_user.id,
            customer_id=data.get('customer_id'),
            items_data=json.dumps(data['items']),
            total_amount=data.get('total_amount', 0.0),
            notes=data.get('notes')
        )
        db.session.add(held_sale)
        db.session.commit()
        
        log_audit('hold_sale', 'held_sale', held_sale.id, {'hold_number': hold_number})
        
        return jsonify({'success': True, 'hold_number': hold_number})
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/api/held-sales')
@login_required
def get_held_sales():
    held_sales = HeldSale.query.order_by(HeldSale.created_at.desc()).all()
    
    return jsonify([{
        'id': h.id,
        'hold_number': h.hold_number,
        'user': h.user.username,
        'total_amount': h.total_amount,
        'created_at': h.created_at.isoformat(),
        'notes': h.notes
    } for h in held_sales])

@app.route('/api/resume-sale/<int:hold_id>', methods=['POST'])
@login_required
def resume_sale(hold_id):
    held_sale = HeldSale.query.get_or_404(hold_id)
    
    try:
        items = json.loads(held_sale.items_data)
        
        db.session.delete(held_sale)
        db.session.commit()
        
        log_audit('resume_sale', 'held_sale', hold_id)
        
        return jsonify({'success': True, 'items': items})
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/sales')
@login_required
def sales_list():
    sales = Sale.query.filter_by(status='completed').order_by(Sale.created_at.desc()).all()
    return render_template('sales.html', sales=sales)

@app.route('/sale/<int:sale_id>')
@login_required
def sale_detail(sale_id):
    sale = Sale.query.get_or_404(sale_id)
    return render_template('sale_detail.html', sale=sale)

@app.route('/api/return', methods=['POST'])
@login_required
def process_return():
    data = request.get_json()
    
    try:
        return_number = generate_return_number()
        
        return_entry = Return(
            return_number=return_number,
            sale_id=data['sale_id'],
            user_id=current_user.id,
            customer_id=data.get('customer_id'),
            total_refund=data['total_refund'],
            reason=data.get('reason'),
            status='processed'
        )
        db.session.add(return_entry)
        db.session.flush()
        
        # Create return items and restore stock
        for item_data in data['items']:
            sale_item = SaleItem.query.get(item_data['sale_item_id'])
            if not sale_item:
                raise Exception(f"Sale item {item_data['sale_item_id']} not found")
            
            return_item = ReturnItem(
                return_id=return_entry.id,
                sale_item_id=sale_item.id,
                quantity=item_data['quantity'],
                refund_amount=item_data['refund_amount']
            )
            db.session.add(return_item)
            
            # Restore stock
            product = Product.query.get(sale_item.product_id)
            if product:
                product.stock_quantity += item_data['quantity']
                product.updated_at = datetime.utcnow()
        
        # Update sale status if all items returned
        sale = Sale.query.get(data['sale_id'])
        if sale:
            sale_items = SaleItem.query.filter_by(sale_id=sale.id).all()
            returned_items = ReturnItem.query.join(Return).filter(
                Return.sale_id == sale.id
            ).all()
            
            total_qty = sum(item.quantity for item in sale_items)
            returned_qty = sum(item.quantity for item in returned_items)
            
            if returned_qty >= total_qty:
                sale.status = 'returned'
        
        db.session.commit()
        
        log_audit('process_return', 'return', return_entry.id, {'return_number': return_number})
        
        # Deduct loyalty points if applicable
        if return_entry.customer_id:
            customer = Customer.query.get(return_entry.customer_id)
            if customer:
                points_to_deduct = int(data['total_refund'] / 10)
                customer.loyalty_points = max(0, customer.loyalty_points - points_to_deduct)
                db.session.commit()
        
        return jsonify({'success': True, 'return_number': return_number})
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 400

@app.route('/returns')
@login_required
def returns_list():
    returns = Return.query.order_by(Return.created_at.desc()).all()
    return render_template('returns.html', returns=returns)

@app.route('/receipt/<int:sale_id>')
@login_required
def print_receipt(sale_id):
    sale = Sale.query.get_or_404(sale_id)
    return render_template('receipt.html', sale=sale)

@app.route('/receipt/<int:sale_id>/pdf')
@login_required
def generate_receipt_pdf(sale_id):
    sale = Sale.query.get_or_404(sale_id)
    
    # Create PDF in memory
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=(4*inch, 8*inch))  # Receipt size
    elements = []
    styles = getSampleStyleSheet()
    
    # Title
    title = Paragraph("RECEIPT", styles['Heading1'])
    elements.append(title)
    elements.append(Spacer(1, 0.2*inch))
    
    # Store info (placeholder)
    store_info = [
        ["My Store"],
        ["123 Main Street"],
        ["City, State 12345"],
        ["Phone: (555) 123-4567"]
    ]
    store_table = Table(store_info)
    store_table.setStyle(TableStyle([
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
    ]))
    elements.append(store_table)
    elements.append(Spacer(1, 0.2*inch))
    
    # Receipt details
    details = [
        ["Invoice:", sale.invoice_number],
        ["Date:", sale.created_at.strftime('%Y-%m-%d %H:%M:%S')],
        ["Cashier:", current_user.username],
    ]
    if sale.customer:
        details.append(["Customer:", sale.customer.name])
    
    details_table = Table(details)
    details_table.setStyle(TableStyle([
        ('ALIGN', (0, 0), (0, -1), 'LEFT'),
        ('ALIGN', (1, 0), (-1, -1), 'RIGHT'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
    ]))
    elements.append(details_table)
    elements.append(Spacer(1, 0.2*inch))
    
    # Items table
    items_data = [["Item", "Qty", "Price", "Total"]]
    for item in sale.items:
        items_data.append([
            item.product.name[:20],  # Truncate long names
            str(item.quantity),
            f"${item.price:.2f}",
            f"${item.subtotal:.2f}"
        ])
    
    items_table = Table(items_data, colWidths=[2*inch, 0.5*inch, 0.75*inch, 0.75*inch])
    items_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.black),
    ]))
    elements.append(items_table)
    elements.append(Spacer(1, 0.2*inch))
    
    # Totals
    totals = [
        ["Subtotal:", f"${sale.total_amount + sale.discount - sale.tax:.2f}"],
        ["Discount:", f"-${sale.discount:.2f}"],
        ["Tax:", f"${sale.tax:.2f}"],
        ["Total:", f"${sale.total_amount:.2f}"],
        ["Payment:", sale.payment_method.upper()]
    ]
    
    totals_table = Table(totals, colWidths=[2.5*inch, 1.5*inch])
    totals_table.setStyle(TableStyle([
        ('ALIGN', (0, 0), (0, -1), 'LEFT'),
        ('ALIGN', (1, 0), (-1, -1), 'RIGHT'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('LINEABOVE', (0, -2, -1, -2), 1, colors.black),
    ]))
    elements.append(totals_table)
    elements.append(Spacer(1, 0.3*inch))
    
    # Footer
    footer = Paragraph("Thank you for your business!", styles['Normal'])
    elements.append(footer)
    
    doc.build(elements)
    buffer.seek(0)
    
    return send_file(
        buffer,
        mimetype='application/pdf',
        as_attachment=True,
        download_name=f'receipt_{sale.invoice_number}.pdf'
    )

@app.route('/reports')
@login_required
def reports():
    if current_user.role not in ['admin', 'manager']:
        return redirect(url_for('dashboard'))
    
    # Sales report data
    start_date = request.args.get('start_date', (datetime.now() - timedelta(days=30)).strftime('%Y-%m-%d'))
    end_date = request.args.get('end_date', datetime.now().strftime('%Y-%m-%d'))
    
    sales = Sale.query.filter(
        Sale.status == 'completed',
        db.func.date(Sale.created_at) >= start_date,
        db.func.date(Sale.created_at) <= end_date
    ).all()
    
    total_sales = sum(sale.total_amount for sale in sales)
    total_transactions = len(sales)
    
    # Group by product
    product_sales = {}
    for sale in sales:
        for item in sale.items:
            if item.product_id not in product_sales:
                product_sales[item.product_id] = {
                    'name': item.product.name,
                    'quantity': 0,
                    'revenue': 0
                }
            product_sales[item.product_id]['quantity'] += item.quantity
            product_sales[item.product_id]['revenue'] += item.subtotal
    
    return render_template('reports.html', 
                         sales=sales,
                         total_sales=total_sales,
                         total_transactions=total_transactions,
                         product_sales=product_sales,
                         start_date=start_date,
                         end_date=end_date)

@app.route('/api/reports/export')
@login_required
def export_reports():
    if current_user.role not in ['admin', 'manager']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    start_date = request.args.get('start_date', (datetime.now() - timedelta(days=30)).strftime('%Y-%m-%d'))
    end_date = request.args.get('end_date', datetime.now().strftime('%Y-%m-%d'))
    
    sales = Sale.query.filter(
        Sale.status == 'completed',
        db.func.date(Sale.created_at) >= start_date,
        db.func.date(Sale.created_at) <= end_date
    ).all()
    
    # Create CSV
    import csv
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(['Invoice Number', 'Date', 'Customer', 'Total', 'Payment Method', 'Cashier'])
    
    for sale in sales:
        writer.writerow([
            sale.invoice_number,
            sale.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            sale.customer.name if sale.customer else 'Walk-in',
            sale.total_amount,
            sale.payment_method,
            sale.user.username
        ])
    
    output.seek(0)
    
    return send_file(
        io.BytesIO(output.getvalue().encode('utf-8')),
        mimetype='text/csv',
        as_attachment=True,
        download_name=f'sales_report_{start_date}_{end_date}.csv'
    )

@app.route('/api/audit-log/export')
@login_required
def export_audit_log():
    if current_user.role != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    audit_logs = AuditLog.query.order_by(AuditLog.created_at.desc()).all()
    
    import csv
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(['Date', 'User', 'Action', 'Entity Type', 'Entity ID', 'Details', 'IP Address'])
    
    for log in audit_logs:
        writer.writerow([
            log.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            log.user.username if log.user else 'Unknown',
            log.action,
            log.entity_type,
            log.entity_id,
            log.details,
            log.ip_address
        ])
    
    output.seek(0)
    
    return send_file(
        io.BytesIO(output.getvalue().encode('utf-8')),
        mimetype='text/csv',
        as_attachment=True,
        download_name=f'audit_log_{datetime.now().strftime("%Y%m%d")}.csv'
    )

@app.route('/inventory')
@login_required
def inventory():
    if current_user.role not in ['admin', 'manager']:
        return redirect(url_for('dashboard'))
    
    products = Product.query.order_by(Product.name).all()
    categories = Category.query.all()
    low_stock = Product.query.filter(
        Product.stock_quantity <= Product.min_stock_level,
        Product.is_active == True
    ).all()
    
    return render_template('inventory.html', products=products, categories=categories, low_stock=low_stock)

@app.route('/api/product', methods=['POST'])
@login_required
def create_product():
    if current_user.role not in ['admin', 'manager']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    
    product = Product(
        name=data['name'],
        barcode=data.get('barcode'),
        sku=data.get('sku'),
        price=data['price'],
        cost=data.get('cost', 0.0),
        stock_quantity=data.get('stock_quantity', 0),
        min_stock_level=data.get('min_stock_level', 10),
        category_id=data.get('category_id'),
        description=data.get('description')
    )
    db.session.add(product)
    db.session.commit()
    
    log_audit('create_product', 'product', product.id, {'name': product.name})
    
    return jsonify({'success': True, 'product_id': product.id})

@app.route('/api/product/<int:product_id>', methods=['PUT'])
@login_required
def update_product(product_id):
    if current_user.role not in ['admin', 'manager']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    product = Product.query.get_or_404(product_id)
    data = request.get_json()
    
    product.name = data.get('name', product.name)
    product.barcode = data.get('barcode', product.barcode)
    product.sku = data.get('sku', product.sku)
    product.price = data.get('price', product.price)
    product.cost = data.get('cost', product.cost)
    product.stock_quantity = data.get('stock_quantity', product.stock_quantity)
    product.min_stock_level = data.get('min_stock_level', product.min_stock_level)
    product.category_id = data.get('category_id', product.category_id)
    product.description = data.get('description', product.description)
    product.updated_at = datetime.utcnow()
    
    db.session.commit()
    
    log_audit('update_product', 'product', product_id)
    
    return jsonify({'success': True})

@app.route('/customers')
@login_required
def customers():
    if current_user.role not in ['admin', 'manager']:
        return redirect(url_for('dashboard'))
    
    customers = Customer.query.order_by(Customer.name).all()
    return render_template('customers.html', customers=customers)

@app.route('/api/customer', methods=['POST'])
@login_required
def create_customer():
    if current_user.role not in ['admin', 'manager']:
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    
    customer = Customer(
        name=data['name'],
        email=data.get('email'),
        phone=data.get('phone'),
        address=data.get('address')
    )
    db.session.add(customer)
    db.session.commit()
    
    log_audit('create_customer', 'customer', customer.id, {'name': customer.name})
    
    return jsonify({'success': True, 'customer_id': customer.id})

@app.route('/users')
@login_required
def users():
    if current_user.role != 'admin':
        return redirect(url_for('dashboard'))
    
    users = User.query.all()
    return render_template('users.html', users=users)

@app.route('/api/user', methods=['POST'])
@login_required
def create_user():
    if current_user.role != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    
    if User.query.filter_by(username=data['username']).first():
        return jsonify({'error': 'Username already exists'}), 400
    
    user = User(
        username=data['username'],
        email=data['email'],
        password_hash=generate_password_hash(data['password']),
        role=data.get('role', 'cashier')
    )
    db.session.add(user)
    db.session.commit()
    
    log_audit('create_user', 'user', user.id, {'username': user.username})
    
    return jsonify({'success': True, 'user_id': user.id})

@app.route('/api/cash-session', methods=['POST'])
@login_required
def open_cash_session():
    data = request.get_json()
    
    # Close any existing open sessions
    open_sessions = CashSession.query.filter_by(user_id=current_user.id, status='open').all()
    for s in open_sessions:
        s.status = 'closed'
        s.closed_at = datetime.utcnow()
        db.session.commit()
    
    session_entry = CashSession(
        user_id=current_user.id,
        opening_balance=data['opening_balance'],
        status='open'
    )
    db.session.add(session_entry)
    db.session.commit()
    
    log_audit('open_cash_session', 'cash_session', session_entry.id)
    
    return jsonify({'success': True, 'session_id': session_entry.id})

@app.route('/api/cash-session/close', methods=['POST'])
@login_required
def close_cash_session():
    data = request.get_json()
    
    session_entry = CashSession.query.filter_by(user_id=current_user.id, status='open').first()
    if not session_entry:
        return jsonify({'error': 'No open session found'}), 400
    
    session_entry.closing_balance = data['closing_balance']
    session_entry.status = 'closed'
    session_entry.closed_at = datetime.utcnow()
    db.session.commit()
    
    log_audit('close_cash_session', 'cash_session', session_entry.id)
    
    return jsonify({'success': True})

# Initialize database
def init_db():
    with app.app_context():
        db.create_all()
        
        # Create admin user if not exists
        admin = User.query.filter_by(username='admin').first()
        if not admin:
            admin = User(
                username='admin',
                email='admin@pos.local',
                password_hash=generate_password_hash('admin123'),
                role='admin'
            )
            db.session.add(admin)
            db.session.commit()
            print("Admin user created: username=admin, password=admin123")

if __name__ == '__main__':
    init_db()
    app.run(debug=True, host='0.0.0.0', port=5000)
