document.addEventListener('DOMContentLoaded', () => {

    // --- STATE MANAGEMENT --- //
    const demoUsers = {
        owner: { id: "1", name: "Sarah Johnson", email: "sarah@shopowner.com", role: "owner" },
        staff: { id: "2", name: "Mike Chen", email: "mike@staff.com", role: "staff" }
    };

    let stockItems = [
        { id: "1", name: "Coca-Cola 24 Pack", category: "Food & Beverages", quantity: 25, costPrice: 15.00, sellingPrice: 20.00, supplier: "Beverage Distributors Inc", lowStockThreshold: 10, createdAt: new Date(2024, 0, 15), updatedAt: new Date() },
        { id: "2", name: "Samsung Galaxy Phone Case", category: "Electronics", quantity: 3, costPrice: 8.00, sellingPrice: 15.00, supplier: "Tech Accessories Co", lowStockThreshold: 5, createdAt: new Date(2024, 0, 20), updatedAt: new Date() },
        { id: "3", name: "Blue Denim Jeans", category: "Clothing", quantity: 0, costPrice: 25.00, sellingPrice: 45.00, supplier: "Fashion Wholesale Ltd", lowStockThreshold: 3, createdAt: new Date(2024, 1, 1), updatedAt: new Date() },
        { id: "4", name: "Wireless Bluetooth Headphones", category: "Electronics", quantity: 8, costPrice: 35.00, sellingPrice: 59.99, supplier: "Tech Accessories Co", lowStockThreshold: 5, createdAt: new Date(2024, 1, 5), updatedAt: new Date() },
        { id: "5", name: "Organic Green Tea", category: "Food & Beverages", quantity: 15, costPrice: 8.50, sellingPrice: 12.99, supplier: "Health Foods Direct", lowStockThreshold: 8, createdAt: new Date(2024, 1, 10), updatedAt: new Date() },
    ];

    let sales = [
        { id: "1", stockItemId: "1", stockItemName: "Coca-Cola 24 Pack", quantity: 3, unitPrice: 20.00, totalAmount: 60.00, profit: 15.00, timestamp: new Date(2024, 1, 20, 14, 30), soldBy: "Sarah Johnson" },
        { id: "2", stockItemId: "4", stockItemName: "Wireless Bluetooth Headphones", quantity: 2, unitPrice: 59.99, totalAmount: 119.98, profit: 49.98, timestamp: new Date(2024, 1, 19, 11, 15), soldBy: "Mike Chen" },
        { id: "3", stockItemId: "5", stockItemName: "Organic Green Tea", quantity: 5, unitPrice: 12.99, totalAmount: 64.95, profit: 22.45, timestamp: new Date(2024, 1, 18, 16, 45), soldBy: "Sarah Johnson" },
    ];

    let currentUser = demoUsers.owner;
    let currentView = 'dashboard';
    let editingItem = null;
    let charts = {}; // To hold chart instances

    // --- DOM ELEMENT SELECTORS --- //
    const views = {
        dashboard: document.getElementById('dashboard-view'),
        inventory: document.getElementById('inventory-view'),
        sales: document.getElementById('sales-view'),
        analytics: document.getElementById('analytics-view'),
        export: document.getElementById('export-view'),
        form: document.getElementById('form-view'),
    };
    const navButtons = {
        dashboard: document.getElementById('nav-dashboard'),
        inventory: document.getElementById('nav-inventory'),
        sales: document.getElementById('nav-sales'),
        analytics: document.getElementById('nav-analytics'),
        export: document.getElementById('nav-export'),
    };
    const userProfileContainer = document.getElementById('user-profile-container');
    const addStockBtnContainer = document.getElementById('add-stock-btn-container');
    const alertBadgeContainer = document.getElementById('alert-badge-container');
    const demoNotice = document.getElementById('demo-notice');

    // --- PERMISSIONS --- //
    const getPermissions = () => ({
        canAddItems: currentUser.role === 'owner',
        canDeleteItems: currentUser.role === 'owner',
        canViewAnalytics: currentUser.role === 'owner',
    });

    // --- TOAST NOTIFICATION --- //
    const showToast = (title, description, variant = 'default') => {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${variant === 'destructive' ? 'toast-destructive' : ''}`;
        toast.innerHTML = `
            <div class="toast-title">${title}</div>
            <div class="toast-description">${description}</div>
        `;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.5s forwards';
            setTimeout(() => toast.remove(), 500);
        }, 3000);
    };
    
    // --- RENDER FUNCTIONS --- //
    
    const render = () => {
        const permissions = getPermissions();
        // Destroy old charts before rendering new view
        Object.values(charts).forEach(chart => chart.destroy());
        charts = {};
        
        // Hide all views
        Object.values(views).forEach(view => view.classList.add('hidden'));
        // Show current view
        if (views[currentView]) {
            views[currentView].classList.remove('hidden');
        }

        // Update nav button active states
        Object.values(navButtons).forEach(btn => btn.classList.remove('active'));
        if (navButtons[currentView]) navButtons[currentView].classList.add('active');
        
        // Conditionally show analytics nav
        navButtons.analytics.style.display = permissions.canViewAnalytics ? 'inline-flex' : 'none';

        renderHeader();
        
        switch (currentView) {
            case 'dashboard': renderDashboard(); break;
            case 'inventory': renderStockList(); break;
            case 'sales': renderSales(); break;
            case 'analytics': if (permissions.canViewAnalytics) renderAnalytics(); break;
            case 'export': renderExport(); break;
            case 'form': renderForm(); break;
        }
        lucide.createIcons(); // Re-render icons
    };
    
    const renderHeader = () => {
        // User Profile
        const initials = currentUser.name.split(' ').map(n => n[0]).join('');
        userProfileContainer.innerHTML = `
            <div class="user-profile">
                <div class="user-avatar">${initials}</div>
                <div class="user-details">
                    <p>${currentUser.name}</p>
                    <span class="badge ${currentUser.role === 'owner' ? '' : 'badge-secondary'}">${currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1)}</span>
                </div>
                <select id="role-switcher" class="select" style="width: 100px; height: 2.25rem;">
                    <option value="owner" ${currentUser.role === 'owner' ? 'selected' : ''}>Owner</option>
                    <option value="staff" ${currentUser.role === 'staff' ? 'selected' : ''}>Staff</option>
                </select>
                <button id="logout-btn" class="btn btn-ghost btn-sm" title="Logout"><i data-lucide="log-out"></i></button>
            </div>
        `;

        // Add Stock Button
        addStockBtnContainer.innerHTML = getPermissions().canAddItems 
            ? `<button id="add-stock-btn" class="btn btn-success btn-lg"><i data-lucide="plus"></i>Add Stock</button>`
            : '';

        // Alert Badge
        const lowStockCount = stockItems.filter(item => item.quantity > 0 && item.quantity <= item.lowStockThreshold).length;
        const outOfStockCount = stockItems.filter(item => item.quantity === 0).length;
        const totalAlerts = lowStockCount + outOfStockCount;
        alertBadgeContainer.innerHTML = totalAlerts > 0 ? `
            <div class="flex items-center gap-1">
                <i data-lucide="bell" class="text-warning" style="color: var(--warning);"></i>
                <span class="badge badge-warning">${totalAlerts} alerts</span>
            </div>
        ` : '';
    };

    const renderDashboard = () => {
        const totalItems = stockItems.length;
        const totalQuantity = stockItems.reduce((sum, item) => sum + item.quantity, 0);
        const lowStockCount = stockItems.filter(item => item.quantity > 0 && item.quantity <= item.lowStockThreshold).length;
        const outOfStockCount = stockItems.filter(item => item.quantity === 0).length;
        const totalValue = stockItems.reduce((sum, item) => sum + (item.quantity * item.sellingPrice), 0);

        views.dashboard.innerHTML = `
            <div>
                <h1 class="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent" style="font-size: 1.875rem; font-weight: bold; background: var(--gradient-primary); -webkit-background-clip: text; background-clip: text; color: transparent;">
                    Stock Manager Dashboard
                </h1>
                <p class="text-muted-foreground mt-2" style="color: var(--muted-foreground); margin-top: 0.5rem;">
                    Monitor and manage your retail inventory
                </p>
            </div>
            <div class="dashboard-grid">
                ${[
                    { title: "Total Items", value: totalItems, desc: `${totalQuantity} units in stock`, icon: 'package', gradient: 'var(--gradient-primary)' },
                    { title: "Low Stock Alerts", value: lowStockCount, desc: "Items running low", icon: 'alert-triangle', gradient: 'var(--gradient-warning)' },
                    { title: "Out of Stock", value: outOfStockCount, desc: "Items to restock", icon: 'package-x', gradient: 'var(--gradient-danger)' },
                    { title: "Total Value", value: `$${totalValue.toFixed(0)}`, desc: "Current inventory value", icon: 'dollar-sign', gradient: 'var(--gradient-success)' },
                ].map(stat => `
                    <div class="card stat-card">
                        <div class="card-header">
                            <div class="stat-card-header">
                                <h3 class="stat-card-title">${stat.title}</h3>
                                <div class="stat-card-icon" style="background: ${stat.gradient};"><i data-lucide="${stat.icon}"></i></div>
                            </div>
                        </div>
                        <div class="card-content">
                            <div class="stat-card-value">${stat.value}</div>
                            <p class="stat-card-desc">${stat.desc}</p>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    };

    const renderStockList = () => {
        const searchInput = document.getElementById('search-input');
        const filterSelect = document.getElementById('filter-select');
        const sortSelect = document.getElementById('sort-select');
        
        const searchTerm = searchInput.value.toLowerCase();
        const filterBy = filterSelect.value;
        const sortBy = sortSelect.value;

        if (filterSelect.options.length === 0) {
            [{v:'all',t:'All Items'},{v:'healthy',t:'In Stock'},{v:'low',t:'Low Stock'},{v:'out',t:'Out of Stock'}].forEach(o=>filterSelect.add(new Option(o.t,o.v)));
            [{v:'name',t:'Name'},{v:'quantity',t:'Quantity'},{v:'category',t:'Category'},{v:'updated',t:'Recently Updated'}].forEach(o=>sortSelect.add(new Option(o.t,o.v)));
        }

        const getStatus = (item) => {
            if (item.quantity === 0) return 'out';
            if (item.quantity <= item.lowStockThreshold) return 'low';
            return 'healthy';
        };

        const filteredItems = stockItems
            .filter(item => {
                const matchesSearch = item.name.toLowerCase().includes(searchTerm) ||
                                   item.category.toLowerCase().includes(searchTerm) ||
                                   item.supplier.toLowerCase().includes(searchTerm);
                if (!matchesSearch) return false;
                if (filterBy === 'all') return true;
                return getStatus(item) === filterBy;
            })
            .sort((a, b) => {
                switch (sortBy) {
                    case 'name': return a.name.localeCompare(b.name);
                    case 'quantity': return b.quantity - a.quantity;
                    case 'category': return a.category.localeCompare(b.category);
                    case 'updated': return b.updatedAt.getTime() - a.updatedAt.getTime();
                    default: return 0;
                }
            });

        document.getElementById('inventory-summary').innerHTML = `
            <span>Showing ${filteredItems.length} of ${stockItems.length} items</span>
            ${searchTerm ? `<button id="clear-search-btn" class="btn btn-ghost btn-sm">Clear search</button>` : ''}
        `;

        const container = document.getElementById('stock-list-container');
        if (filteredItems.length === 0) {
            container.innerHTML = `<p style="text-align:center; color: var(--muted-foreground); padding: 3rem 0;">No items match your criteria.</p>`;
            return;
        }

        container.innerHTML = filteredItems.map(item => {
            const status = getStatus(item);
            const statusText = { healthy: 'In Stock', low: 'Low Stock', out: 'Out of Stock'}[status];
            const statusColor = { healthy: 'status-healthy', low: 'status-low', out: 'status-out'}[status];
            const quantityColor = { healthy: 'text-success', low: 'text-low-stock', out: 'text-destructive'}[status];
            const profitMargin = item.costPrice > 0 ? (((item.sellingPrice - item.costPrice) / item.costPrice) * 100).toFixed(1) : 0;

            return `
                <div class="card stock-card" data-id="${item.id}">
                    <div class="card-header">
                        <div class="stock-card-header">
                            <div class="stock-card-info">
                                <h3 class="card-title">${item.name}</h3>
                                <p>${item.category}</p>
                            </div>
                            <span class="badge badge-status ${statusColor}">${statusText}</span>
                        </div>
                    </div>
                    <div class="card-content" style="display: flex; flex-direction: column; gap: 1rem;">
                        <div class="quantity-control">
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <i data-lucide="package" style="color: var(--muted-foreground);"></i>
                                <span style="font-weight: 500;">Quantity:</span>
                                <span class="quantity-value ${quantityColor}">${item.quantity}</span>
                            </div>
                            <div style="display: flex; gap: 0.25rem;">
                                <button class="btn btn-outline btn-sm quantity-btn" data-change="-1" ${item.quantity === 0 ? 'disabled' : ''} style="width: 2rem; height: 2rem; padding: 0;"><i data-lucide="minus"></i></button>
                                <button class="btn btn-outline btn-sm quantity-btn" data-change="1" style="width: 2rem; height: 2rem; padding: 0;"><i data-lucide="plus"></i></button>
                            </div>
                        </div>
                        <div class="price-grid">
                            <div class="price-box"><p class="label">Cost Price</p><p class="value">$${item.costPrice.toFixed(2)}</p></div>
                            <div class="price-box"><p class="label">Selling Price</p><p class="value text-success">$${item.sellingPrice.toFixed(2)}</p></div>
                        </div>
                        <div class="stock-card-details">
                            <div class="detail-row"><span>Profit Margin:</span><span style="font-weight: 500;">${profitMargin}%</span></div>
                            <div class="detail-row"><span>Supplier:</span><span style="font-weight: 500;">${item.supplier}</span></div>
                        </div>
                        <button class="btn btn-outline edit-item-btn" style="width: 100%; margin-top: 0.75rem;">Edit Item</button>
                    </div>
                </div>
            `;
        }).join('');
    };
    
    const renderSales = () => {
        const availableItems = stockItems.filter(item => item.quantity > 0);
        views.sales.innerHTML = `
            <div class="sales-grid">
                <div class="card">
                    <div class="card-header"><h3 class="card-title" style="display:flex; align-items:center; gap:0.5rem;"><i data-lucide="shopping-cart"></i>Record Sale</h3></div>
                    <div class="card-content">
                        <form id="sale-form" style="display:flex; flex-direction:column; gap:1rem;">
                            <div>
                                <label for="sale-item-select" class="label">Select Item</label>
                                <select id="sale-item-select" class="select">
                                    <option value="">Choose an item...</option>
                                    ${availableItems.map(item => `<option value="${item.id}">${item.name} (${item.quantity} available)</option>`).join('')}
                                </select>
                            </div>
                            <div id="sale-item-details-container"></div>
                            <div>
                                <label for="sale-quantity" class="label">Quantity to Sell</label>
                                <input type="number" id="sale-quantity" class="input" min="1" placeholder="Enter quantity">
                            </div>
                            <div id="sale-summary-container"></div>
                            <button type="submit" class="btn btn-success" style="width:100%;"><i data-lucide="dollar-sign"></i>Record Sale</button>
                        </form>
                    </div>
                </div>
                <div>
                    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:1rem;">
                        <h3 class="text-lg font-semibold" style="font-size: 1.125rem; font-weight: 600;">Recent Sales</h3>
                        <span class="badge badge-secondary">${sales.length} transactions</span>
                    </div>
                    <div class="recent-sales-list">
                        ${sales.length > 0 ? sales.map(sale => `
                            <div class="sale-item">
                                <div class="sale-item-header">
                                    <div>
                                        <p class="sale-item-name">${sale.stockItemName}</p>
                                        <p class="sale-item-details">${sale.quantity}x @ $${sale.unitPrice.toFixed(2)} • ${sale.timestamp.toLocaleDateString()}</p>
                                    </div>
                                    <div class="sale-item-amount">
                                        <p class="sale-item-total">$${sale.totalAmount.toFixed(2)}</p>
                                        <p class="sale-item-profit">Profit: $${sale.profit.toFixed(2)}</p>
                                    </div>
                                </div>
                            </div>
                        `).join('') : `<p style="text-align:center; color: var(--muted-foreground); padding: 2rem 0;">No sales recorded yet.</p>`}
                    </div>
                </div>
            </div>
        `;
    };

    const renderAnalytics = () => {
        const totalSales = sales.reduce((sum, s) => sum + s.totalAmount, 0);
        const totalProfit = sales.reduce((sum, s) => sum + s.profit, 0);
        const totalItemsSold = sales.reduce((sum, s) => sum + s.quantity, 0);
        const avgOrderValue = sales.length > 0 ? totalSales / sales.length : 0;

        const itemSales = sales.reduce((acc, sale) => {
            acc[sale.stockItemName] = (acc[sale.stockItemName] || { revenue: 0, quantity: 0 });
            acc[sale.stockItemName].revenue += sale.totalAmount;
            acc[sale.stockItemName].quantity += sale.quantity;
            return acc;
        }, {});
        const topItems = Object.entries(itemSales).map(([name, data]) => ({name, ...data})).sort((a,b) => b.revenue - a.revenue).slice(0, 5);

        const categorySales = stockItems.reduce((acc, item) => {
            const revenue = sales.filter(s => s.stockItemId === item.id).reduce((sum, s) => sum + s.totalAmount, 0);
            if (revenue > 0) {
                acc[item.category] = (acc[item.category] || 0) + revenue;
            }
            return acc;
        }, {});
        
        views.analytics.innerHTML = `
            <div>
                <h2 class="text-2xl font-bold mb-2" style="font-size: 1.5rem; font-weight: bold; margin-bottom: 0.5rem;">Sales Analytics</h2>
                <p class="text-muted-foreground">Track your business performance and insights</p>
            </div>
            <div class="dashboard-grid">
                 ${[
                    { title: "Total Sales", value: `$${totalSales.toFixed(2)}`, icon: 'dollar-sign', gradient: 'var(--gradient-success)' },
                    { title: "Total Profit", value: `$${totalProfit.toFixed(2)}`, icon: 'trending-up', gradient: 'var(--gradient-primary)' },
                    { title: "Items Sold", value: totalItemsSold, icon: 'shopping-cart', gradient: 'var(--gradient-warning)' },
                    { title: "Avg. Order Value", value: `$${avgOrderValue.toFixed(2)}`, icon: 'package', gradient: 'var(--gradient-danger)' },
                ].map(stat => `
                    <div class="card stat-card">
                        <div class="card-content" style="padding:1rem;">
                            <div class="stat-card-header">
                                <div>
                                    <p class="stat-card-title">${stat.title}</p>
                                    <p class="stat-card-value" style="font-size:1.5rem;">${stat.value}</p>
                                </div>
                                <div class="stat-card-icon" style="background: ${stat.gradient};"><i data-lucide="${stat.icon}"></i></div>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
            <div class="analytics-grid-lg-2" style="margin-top: 1.5rem;">
                <div class="card"><div class="card-header"><h3 class="card-title">Daily Sales</h3></div><div class="card-content"><canvas id="salesChart"></canvas></div></div>
                <div class="card"><div class="card-header"><h3 class="card-title">Sales by Category</h3></div><div class="card-content"><canvas id="categoryChart"></canvas></div></div>
            </div>
            <div class="card" style="margin-top: 1.5rem;">
                <div class="card-header"><h3 class="card-title" style="display:flex; align-items:center; gap:0.5rem;"><i data-lucide="award"></i>Top Selling Items</h3></div>
                <div class="card-content" style="display:flex; flex-direction:column; gap:0.75rem;">
                    ${topItems.length > 0 ? topItems.map((item, index) => `
                        <div class="top-item">
                            <div style="display:flex; align-items:center; gap:0.75rem;">
                                <span class="badge badge-secondary" style="width:1.5rem; height:1.5rem; display:flex; justify-content:center; align-items:center; padding:0;">${index+1}</span>
                                <div>
                                    <p style="font-weight:500;">${item.name}</p>
                                    <p style="font-size:0.875rem; color:var(--muted-foreground);">${item.quantity} units sold</p>
                                </div>
                            </div>
                            <p style="font-weight:bold; color:var(--success);">$${item.revenue.toFixed(2)}</p>
                        </div>
                    `).join('') : '<p style="text-align:center; color: var(--muted-foreground); padding: 2rem 0;">No sales data available.</p>'}
                </div>
            </div>
        `;
        setupCharts(categorySales);
    };

    const renderExport = () => {
        views.export.innerHTML = `
            <div>
                <h2 class="text-2xl font-bold mb-2" style="font-size: 1.5rem; font-weight: bold; margin-bottom: 0.5rem;">Export & Reports</h2>
                <p class="text-muted-foreground">Download your data and generate reports</p>
            </div>
            <div class="dashboard-grid" style="grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));">
                <div class="card">
                    <div class="card-header"><h3 class="card-title" style="font-size:1.125rem; display:flex; align-items:center; gap:0.5rem;"><i data-lucide="package"></i>Stock Data</h3></div>
                    <div class="card-content">
                        <p style="font-size:0.875rem; color:var(--muted-foreground); margin-bottom:0.75rem;">Export complete inventory data as a CSV file.</p>
                        <button id="export-stock-btn" class="btn btn-outline" style="width:100%;"><i data-lucide="file-text"></i>Download CSV</button>
                    </div>
                </div>
                <div class="card">
                    <div class="card-header"><h3 class="card-title" style="font-size:1.125rem; display:flex; align-items:center; gap:0.5rem;"><i data-lucide="bar-chart-3"></i>Sales Report</h3></div>
                    <div class="card-content">
                        <p style="font-size:0.875rem; color:var(--muted-foreground); margin-bottom:0.75rem;">Download detailed sales transactions as a CSV file.</p>
                        <button id="export-sales-btn" class="btn btn-outline" style="width:100%;" ${sales.length === 0 ? 'disabled' : ''}><i data-lucide="file-text"></i>Download CSV</button>
                    </div>
                </div>
                <div class="card">
                    <div class="card-header"><h3 class="card-title" style="font-size:1.125rem; display:flex; align-items:center; gap:0.5rem;"><i data-lucide="file-text"></i>Summary Report</h3></div>
                    <div class="card-content">
                        <p style="font-size:0.875rem; color:var(--muted-foreground); margin-bottom:0.75rem;">Generate a comprehensive business summary.</p>
                        <button id="export-summary-btn" class="btn" style="width:100%;"><i data-lucide="download"></i>Generate Report</button>
                    </div>
                </div>
            </div>
        `;
    };

    const renderForm = () => {
        const categories = ["Food & Beverages", "Electronics", "Clothing", "Health & Beauty", "Home & Garden", "Other"];
        views.form.innerHTML = `
            <div class="card">
                <div class="card-header" style="display:flex; align-items:center; justify-content:space-between;">
                    <h3 class="card-title">${editingItem ? 'Edit Stock Item' : 'Add New Stock Item'}</h3>
                    <button id="cancel-form-btn" class="btn btn-ghost btn-sm"><i data-lucide="x"></i></button>
                </div>
                <div class="card-content">
                    <form id="stock-form">
                        <div class="form-grid form-grid-2" style="margin-bottom:1rem;">
                            <div><label for="name" class="label">Item Name *</label><input type="text" id="name" class="input" required value="${editingItem?.name || ''}"></div>
                            <div><label for="category" class="label">Category *</label>
                                <select id="category" class="select" required>
                                    <option value="">Select category</option>
                                    ${categories.map(c => `<option value="${c}" ${editingItem?.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                                </select>
                            </div>
                        </div>
                        <div class="form-grid form-grid-3" style="margin-bottom:1rem;">
                            <div><label for="quantity" class="label">Quantity *</label><input type="number" id="quantity" class="input" required min="0" value="${editingItem?.quantity ?? ''}"></div>
                            <div><label for="costPrice" class="label">Cost Price *</label><input type="number" id="costPrice" class="input" required min="0" step="0.01" value="${editingItem?.costPrice ?? ''}"></div>
                            <div><label for="sellingPrice" class="label">Selling Price *</label><input type="number" id="sellingPrice" class="input" required min="0" step="0.01" value="${editingItem?.sellingPrice ?? ''}"></div>
                        </div>
                        <div class="form-grid form-grid-2" style="margin-bottom:1rem;">
                            <div><label for="supplier" class="label">Supplier *</label><input type="text" id="supplier" class="input" required value="${editingItem?.supplier || ''}"></div>
                            <div><label for="lowStockThreshold" class="label">Low Stock Alert</label><input type="number" id="lowStockThreshold" class="input" min="0" value="${editingItem?.lowStockThreshold || '5'}"></div>
                        </div>
                        <div style="display:flex; gap:0.75rem; padding-top:1rem;">
                            <button type="submit" class="btn" style="flex:1;"><i data-lucide="plus"></i>${editingItem ? 'Update Item' : 'Add to Stock'}</button>
                            <button type="button" id="cancel-form-btn-2" class="btn btn-outline" style="flex:1;">Cancel</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    };

    // --- CHART SETUP --- //
    const setupCharts = (categorySales) => {
        const salesCtx = document.getElementById('salesChart')?.getContext('2d');
        const categoryCtx = document.getElementById('categoryChart')?.getContext('2d');

        const dailySales = sales.reduce((acc, sale) => {
            const date = sale.timestamp.toDateString();
            acc[date] = (acc[date] || 0) + sale.totalAmount;
            return acc;
        }, {});
        const salesChartData = Object.entries(dailySales).slice(-7);

        if (salesCtx) {
            charts.sales = new Chart(salesCtx, {
                type: 'bar',
                data: {
                    labels: salesChartData.map(d => new Date(d[0]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
                    datasets: [{
                        label: 'Daily Sales',
                        data: salesChartData.map(d => d[1]),
                        backgroundColor: 'rgba(59, 130, 246, 0.7)',
                        borderColor: 'rgba(59, 130, 246, 1)',
                        borderWidth: 1
                    }]
                },
                options: { responsive: true, scales: { y: { beginAtZero: true } } }
            });
        }
        
        if (categoryCtx) {
             charts.category = new Chart(categoryCtx, {
                type: 'pie',
                data: {
                    labels: Object.keys(categorySales),
                    datasets: [{
                        label: 'Sales by Category',
                        data: Object.values(categorySales),
                        backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#6366f1', '#8b5cf6'],
                    }]
                },
                options: { responsive: true }
            });
        }
    };
    
    // --- EVENT HANDLERS & LOGIC --- //
    
    const handleNavigation = (view) => {
        currentView = view;
        render();
    };

    const addStockItem = (newItem) => {
        const item = { ...newItem, id: Date.now().toString(), createdAt: new Date(), updatedAt: new Date() };
        stockItems.push(item);
        showToast("Stock Added", `${item.name} has been added.`);
        handleNavigation('inventory');
    };

    const updateStockItem = (updatedData) => {
        stockItems = stockItems.map(item =>
            item.id === editingItem.id ? { ...item, ...updatedData, updatedAt: new Date() } : item
        );
        showToast("Stock Updated", `${updatedData.name} has been updated.`);
        editingItem = null;
        handleNavigation('inventory');
    };

    const updateQuantity = (id, change) => {
        stockItems = stockItems.map(item => {
            if (item.id === id) {
                const newQuantity = Math.max(0, item.quantity + change);
                showToast("Quantity Updated", `${item.name}: ${item.quantity} → ${newQuantity}`);
                return { ...item, quantity: newQuantity, updatedAt: new Date() };
            }
            return item;
        });
        renderStockList();
        renderHeader();
        lucide.createIcons();
    };
    
    const recordSale = (saleData) => {
        const sale = { ...saleData, id: Date.now().toString(), timestamp: new Date() };
        sales.unshift(sale); // Add to beginning
        // Update stock
        stockItems = stockItems.map(item =>
            item.id === sale.stockItemId ? { ...item, quantity: item.quantity - sale.quantity, updatedAt: new Date() } : item
        );
        showToast("Sale Recorded!", `${sale.quantity}x ${sale.stockItemName} sold.`);
        renderSales();
        lucide.createIcons();
    };

    // --- EVENT LISTENERS --- //
    
    Object.keys(navButtons).forEach(key => {
        navButtons[key].addEventListener('click', () => handleNavigation(key));
    });

    document.body.addEventListener('click', e => {
        // Add/Edit buttons
        if (e.target.id === 'add-stock-btn') { editingItem = null; handleNavigation('form'); }
        if (e.target.closest('.edit-item-btn')) {
             if (!getPermissions().canAddItems) {
                showToast("Access Denied", "Only owners can edit items.", "destructive");
                return;
            }
            const card = e.target.closest('.stock-card');
            editingItem = stockItems.find(item => item.id === card.dataset.id);
            handleNavigation('form');
        }
        // Cancel form
        if (e.target.id === 'cancel-form-btn' || e.target.id === 'cancel-form-btn-2') {
            editingItem = null;
            handleNavigation('inventory');
        }
        // Quantity update
        if (e.target.closest('.quantity-btn')) {
            const card = e.target.closest('.stock-card');
            const change = parseInt(e.target.closest('.quantity-btn').dataset.change);
            updateQuantity(card.dataset.id, change);
        }
        // Clear search
        if (e.target.id === 'clear-search-btn') {
            document.getElementById('search-input').value = '';
            renderStockList();
        }
        // Close demo notice
        if (e.target.id === 'close-demo-notice-btn') {
            demoNotice.style.display = 'none';
        }
        // Logout
        if (e.target.id === 'logout-btn') {
            showToast("Logged Out", "This is a demo logout.");
        }
        // Export buttons
        if (e.target.id === 'export-stock-btn') exportToCSV(stockItems, 'stock-inventory.csv', ['name','category','quantity','costPrice','sellingPrice','supplier']);
        if (e.target.id === 'export-sales-btn') exportToCSV(sales, 'sales-report.csv', ['timestamp','stockItemName','quantity','unitPrice','totalAmount','profit','soldBy']);
        if (e.target.id === 'export-summary-btn') generateSummaryReport();
    });

    document.body.addEventListener('change', e => {
        // Role switcher
        if (e.target.id === 'role-switcher') {
            currentUser = demoUsers[e.target.value];
            showToast(`Switched to ${currentUser.role} Role`, `Now viewing as ${currentUser.name}`);
            handleNavigation('dashboard'); // Go to dashboard on role change
        }
        // Inventory filters
        if (e.target.id === 'filter-select' || e.target.id === 'sort-select') {
            renderStockList();
        }
        // Sale item selection
        if (e.target.id === 'sale-item-select') {
            const selectedId = e.target.value;
            const item = stockItems.find(i => i.id === selectedId);
            const detailsContainer = document.getElementById('sale-item-details-container');
            const qtyInput = document.getElementById('sale-quantity');
            qtyInput.value = '';
            document.getElementById('sale-summary-container').innerHTML = '';
            if (item) {
                qtyInput.max = item.quantity;
                detailsContainer.innerHTML = `<div style="padding:0.75rem; background-color:var(--muted); border-radius:0.5rem; font-size:0.875rem; display:flex; flex-direction:column; gap:0.5rem;">
                    <div style="display:flex; justify-content:space-between;"><span>Available:</span> <span style="font-weight:500;">${item.quantity} units</span></div>
                    <div style="display:flex; justify-content:space-between;"><span>Price/unit:</span> <span style="font-weight:500;">$${item.sellingPrice.toFixed(2)}</span></div>
                </div>`;
            } else {
                detailsContainer.innerHTML = '';
            }
        }
    });

    document.body.addEventListener('input', e => {
         // Inventory search
        if (e.target.id === 'search-input') {
            renderStockList();
        }
        // Sale quantity input
        if (e.target.id === 'sale-quantity') {
            const qty = parseInt(e.target.value);
            const selectedId = document.getElementById('sale-item-select').value;
            const item = stockItems.find(i => i.id === selectedId);
            const summaryContainer = document.getElementById('sale-summary-container');
            if (item && qty > 0) {
                const total = item.sellingPrice * qty;
                const profit = (item.sellingPrice - item.costPrice) * qty;
                summaryContainer.innerHTML = `<div style="padding:0.75rem; background-color:rgba(22, 163, 74, 0.1); border-radius:0.5rem; font-size:0.875rem; display:flex; flex-direction:column; gap:0.5rem;">
                    <div style="display:flex; justify-content:space-between; color: var(--success);"><span >Total Amount:</span> <span style="font-weight:bold;">$${total.toFixed(2)}</span></div>
                    <div style="display:flex; justify-content:space-between; color: var(--success);"><span >Profit:</span> <span style="font-weight:500;">$${profit.toFixed(2)}</span></div>
                </div>`;
            } else {
                summaryContainer.innerHTML = '';
            }
        }
    });

    document.body.addEventListener('submit', e => {
        e.preventDefault();
        // Add/Edit Stock Form
        if (e.target.id === 'stock-form') {
            const formData = {
                name: document.getElementById('name').value,
                category: document.getElementById('category').value,
                quantity: parseInt(document.getElementById('quantity').value),
                costPrice: parseFloat(document.getElementById('costPrice').value),
                sellingPrice: parseFloat(document.getElementById('sellingPrice').value),
                supplier: document.getElementById('supplier').value,
                lowStockThreshold: parseInt(document.getElementById('lowStockThreshold').value),
            };
            if (editingItem) {
                updateStockItem(formData);
            } else {
                addStockItem(formData);
            }
        }
        // Record Sale Form
        if (e.target.id === 'sale-form') {
            const itemId = document.getElementById('sale-item-select').value;
            const quantity = parseInt(document.getElementById('sale-quantity').value);
            const item = stockItems.find(i => i.id === itemId);

            if (!item || !quantity || quantity <= 0) {
                showToast("Invalid Sale", "Select an item and enter a valid quantity.", "destructive"); return;
            }
            if (quantity > item.quantity) {
                showToast("Insufficient Stock", `Only ${item.quantity} units available.`, "destructive"); return;
            }

            const saleData = {
                stockItemId: item.id,
                stockItemName: item.name,
                quantity,
                unitPrice: item.sellingPrice,
                totalAmount: item.sellingPrice * quantity,
                profit: (item.sellingPrice - item.costPrice) * quantity,
                soldBy: currentUser.name,
            };
            recordSale(saleData);
        }
    });

    // --- EXPORT FUNCTIONS --- //
    function exportToCSV(data, filename, headers) {
        const csvContent = [
            headers.join(','),
            ...data.map(item => headers.map(header => {
                let val = item[header];
                if (val instanceof Date) val = val.toISOString();
                return typeof val === 'string' && val.includes(',') ? `"${val}"` : val;
            }).join(','))
        ].join('\n');
        downloadFile(csvContent, filename, 'text/csv;charset=utf-8;');
        showToast("Export Successful", `${filename} has been downloaded.`);
    }

    function generateSummaryReport() {
        const totalSales = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
        const totalProfit = sales.reduce((sum, sale) => sum + sale.profit, 0);
        const reportContent = `
        STOCK MANAGEMENT SUMMARY REPORT - ${new Date().toLocaleDateString()}
        ========================================
        INVENTORY OVERVIEW
        ------------------
        Total Items: ${stockItems.length}
        Total Stock Value: $${stockItems.reduce((sum, item) => sum + (item.quantity * item.sellingPrice), 0).toFixed(2)}
        
        SALES OVERVIEW
        --------------
        Total Sales: $${totalSales.toFixed(2)}
        Total Profit: $${totalProfit.toFixed(2)}
        `.trim().replace(/  +/g, '');
        downloadFile(reportContent, 'summary-report.txt', 'text/plain;charset=utf-8;');
        showToast("Report Generated", "Summary report has been downloaded.");
    }
    
    function downloadFile(content, filename, contentType) {
        const blob = new Blob([content], { type: contentType });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();
        URL.revokeObjectURL(link.href);
    }

    // --- INITIAL RENDER --- //
    render();
});