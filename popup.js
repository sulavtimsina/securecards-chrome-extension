class CardManager {
    constructor() {
        this.cards = [];
        this.currentCategory = 'all';
        this.editingCardId = null;
        this.storage = new StorageService();
        this.init();
    }

    async init() {
        await this.loadCards();
        this.setupEventListeners();
        this.renderCards();
        this.updateSyncStatus();
        this.initSettings();
        
        // Listen for storage changes from other tabs/devices
        chrome.storage.onChanged.addListener((changes, area) => {
            if (area === 'sync' || area === 'local') {
                this.handleStorageChange();
            }
        });
    }

    setupEventListeners() {
        document.getElementById('addCardBtn').addEventListener('click', () => this.openModal());
        document.querySelector('.close-btn').addEventListener('click', () => this.closeModal());
        document.querySelector('.cancel-btn').addEventListener('click', () => this.closeModal());
        document.getElementById('cardForm').addEventListener('submit', (e) => this.handleSubmit(e));
        
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchCategory(e));
        });

        document.getElementById('cardNumber').addEventListener('input', (e) => this.formatCardNumber(e));
        document.getElementById('expiry').addEventListener('input', (e) => this.formatExpiry(e));
        document.getElementById('cvv').addEventListener('input', (e) => this.formatCVV(e));
        
        document.getElementById('addCardModal').addEventListener('click', (e) => {
            if (e.target === document.getElementById('addCardModal')) {
                this.closeModal();
            }
        });
        
        // Settings modal
        document.getElementById('settingsBtn').addEventListener('click', () => this.openSettings());
        document.querySelector('.settings-close').addEventListener('click', () => this.closeSettings());
        document.getElementById('settingsModal').addEventListener('click', (e) => {
            if (e.target === document.getElementById('settingsModal')) {
                this.closeSettings();
            }
        });
        
        // Storage settings
        document.getElementById('useSyncStorage').addEventListener('change', (e) => this.handleSyncToggle(e));
        document.getElementById('migrateBtn').addEventListener('click', () => this.migrateToSync());
        
        // Data management
        document.getElementById('exportBtn').addEventListener('click', () => this.exportCards());
        document.getElementById('importBtn').addEventListener('click', () => this.importCards());
        document.getElementById('clearDataBtn').addEventListener('click', () => this.clearAllData());
        
        // Sync status
        document.getElementById('syncStatus').addEventListener('click', () => this.updateSyncStatus());
    }

    formatCardNumber(e) {
        let value = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
        let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
        e.target.value = formattedValue;
    }

    formatExpiry(e) {
        let value = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
        if (value.length >= 2) {
            value = value.substring(0, 2) + '/' + value.substring(2, 4);
        }
        e.target.value = value;
    }

    formatCVV(e) {
        e.target.value = e.target.value.replace(/[^0-9]/gi, '');
    }

    async loadCards() {
        this.cards = await this.storage.loadCards();
    }

    async saveCards() {
        await this.storage.saveCards(this.cards);
        this.updateSyncStatus();
    }

    switchCategory(e) {
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        e.target.classList.add('active');
        this.currentCategory = e.target.dataset.category;
        this.renderCards();
    }

    renderCards() {
        const container = document.getElementById('cardsContainer');
        const filteredCards = this.currentCategory === 'all' 
            ? this.cards 
            : this.cards.filter(card => card.category === this.currentCategory);

        if (filteredCards.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>No cards in this category</p>
                    <p class="sub-text">Click "Add Card" to add a new card</p>
                </div>
            `;
            return;
        }

        container.innerHTML = filteredCards.map(card => this.createCardElement(card)).join('');
        
        container.querySelectorAll('.detail-row').forEach(row => {
            row.addEventListener('click', (e) => {
                if (!e.target.closest('.icon-btn')) {
                    this.copyToClipboard(row.querySelector('.detail-value').textContent, row);
                }
            });
        });

        container.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const cardId = e.target.closest('.card-item').dataset.cardId;
                this.editCard(cardId);
            });
        });

        container.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const cardId = e.target.closest('.card-item').dataset.cardId;
                this.deleteCard(cardId);
            });
        });
    }

    createCardElement(card) {
        const maskedNumber = this.maskCardNumber(card.number);
        return `
            <div class="card-item" data-card-id="${card.id}">
                <div class="card-header">
                    <div>
                        <div class="card-title">${this.escapeHtml(card.name)}</div>
                        <span class="card-category">${card.category}</span>
                    </div>
                    <div class="card-actions">
                        <button class="icon-btn edit-btn" title="Edit">✏️</button>
                        <button class="icon-btn delete delete-btn" title="Delete">🗑️</button>
                    </div>
                </div>
                <div class="card-details">
                    <div class="detail-row" title="Click to copy">
                        <span class="detail-label">Number:</span>
                        <span class="detail-value">${card.number}</span>
                        <span class="copy-indicator">Click to copy</span>
                    </div>
                    <div class="detail-row" title="Click to copy">
                        <span class="detail-label">Expiry:</span>
                        <span class="detail-value">${card.expiry}</span>
                        <span class="copy-indicator">Click to copy</span>
                    </div>
                    <div class="detail-row" title="Click to copy">
                        <span class="detail-label">CVV:</span>
                        <span class="detail-value">${card.cvv}</span>
                        <span class="copy-indicator">Click to copy</span>
                    </div>
                    ${card.cardholderName ? `
                        <div class="detail-row" title="Click to copy">
                            <span class="detail-label">Name:</span>
                            <span class="detail-value">${this.escapeHtml(card.cardholderName)}</span>
                            <span class="copy-indicator">Click to copy</span>
                        </div>
                    ` : ''}
                    ${card.billingAddress ? `
                        <div class="detail-row" title="Click to copy">
                            <span class="detail-label">Address:</span>
                            <span class="detail-value">${this.escapeHtml(card.billingAddress)}</span>
                            <span class="copy-indicator">Click to copy</span>
                        </div>
                    ` : ''}
                    ${card.notes ? `
                        <div class="notes-section">
                            <div class="notes-label">Notes:</div>
                            <div>${this.escapeHtml(card.notes)}</div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }

    maskCardNumber(number) {
        const cleaned = number.replace(/\s/g, '');
        if (cleaned.length <= 4) return number;
        const last4 = cleaned.slice(-4);
        const masked = '*'.repeat(cleaned.length - 4) + last4;
        return masked.match(/.{1,4}/g)?.join(' ') || masked;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    async copyToClipboard(text, element) {
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('Copied to clipboard!');
            
            element.style.background = '#dcfce7';
            setTimeout(() => {
                element.style.background = '';
            }, 300);
        } catch (err) {
            this.showToast('Failed to copy', 'error');
        }
    }

    openModal(card = null) {
        const modal = document.getElementById('addCardModal');
        const form = document.getElementById('cardForm');
        const title = document.getElementById('modalTitle');
        
        if (card) {
            title.textContent = 'Edit Card';
            document.getElementById('cardId').value = card.id;
            document.getElementById('cardName').value = card.name;
            document.getElementById('cardNumber').value = card.number;
            document.getElementById('expiry').value = card.expiry;
            document.getElementById('cvv').value = card.cvv;
            document.getElementById('cardholderName').value = card.cardholderName || '';
            document.getElementById('category').value = card.category;
            document.getElementById('billingAddress').value = card.billingAddress || '';
            document.getElementById('notes').value = card.notes || '';
            this.editingCardId = card.id;
        } else {
            title.textContent = 'Add New Card';
            form.reset();
            this.editingCardId = null;
        }
        
        modal.classList.add('show');
    }

    closeModal() {
        const modal = document.getElementById('addCardModal');
        modal.classList.remove('show');
        document.getElementById('cardForm').reset();
        this.editingCardId = null;
    }

    async handleSubmit(e) {
        e.preventDefault();
        
        const formData = {
            name: document.getElementById('cardName').value.trim(),
            number: document.getElementById('cardNumber').value.trim(),
            expiry: document.getElementById('expiry').value.trim(),
            cvv: document.getElementById('cvv').value.trim(),
            cardholderName: document.getElementById('cardholderName').value.trim(),
            category: document.getElementById('category').value,
            billingAddress: document.getElementById('billingAddress').value.trim(),
            notes: document.getElementById('notes').value.trim()
        };

        if (this.editingCardId) {
            const index = this.cards.findIndex(c => c.id === this.editingCardId);
            if (index !== -1) {
                this.cards[index] = { ...formData, id: this.editingCardId };
                this.showToast('Card updated successfully!');
            }
        } else {
            const newCard = {
                ...formData,
                id: Date.now().toString(),
                createdAt: new Date().toISOString()
            };
            this.cards.push(newCard);
            this.showToast('Card added successfully!');
        }

        await this.saveCards();
        this.renderCards();
        this.closeModal();
    }

    editCard(cardId) {
        const card = this.cards.find(c => c.id === cardId);
        if (card) {
            this.openModal(card);
        }
    }

    async deleteCard(cardId) {
        if (confirm('Are you sure you want to delete this card?')) {
            this.cards = this.cards.filter(c => c.id !== cardId);
            await this.saveCards();
            this.renderCards();
            this.showToast('Card deleted successfully!');
        }
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.style.background = type === 'success' ? '#10b981' : '#ef4444';
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 2000);
    }

    async updateSyncStatus() {
        const status = document.getElementById('syncStatus');
        const icon = status.querySelector('.sync-icon');
        const text = status.querySelector('.sync-text');
        
        const info = await this.storage.getStorageInfo();
        
        if (info.type === 'sync') {
            status.className = 'sync-status synced';
            icon.textContent = '☁️';
            text.textContent = 'Synced';
            status.title = `Using cloud sync (${info.percentUsed}% used)`;
        } else {
            status.className = 'sync-status';
            icon.textContent = '💾';
            text.textContent = 'Local';
            status.title = 'Using local storage only';
        }
    }

    async initSettings() {
        const info = await this.storage.getStorageInfo();
        const prefs = await this.storage.getStoragePreferences();
        
        // Update storage info display
        const storageStatus = document.getElementById('storageStatus');
        const useSyncCheckbox = document.getElementById('useSyncStorage');
        const migrateBtn = document.getElementById('migrateBtn');
        
        // Always enable the checkbox first, then check availability
        useSyncCheckbox.disabled = false;
        
        if (info.type === 'sync') {
            const percentUsed = info.percentUsed || 0;
            storageStatus.textContent = `Cloud Sync Active - ${percentUsed}% used (${this.formatBytes(info.bytesInUse || 0)} / ${this.formatBytes(100000)})`;
            useSyncCheckbox.checked = true;
            migrateBtn.style.display = 'none';
            
            // Show usage bar
            const usageBar = document.getElementById('storageUsage');
            usageBar.innerHTML = `<div class="storage-usage-bar" style="width: ${percentUsed}%"></div>`;
        } else if (info.syncAvailable) {
            storageStatus.textContent = 'Local Storage Active - Cloud Sync Available';
            useSyncCheckbox.checked = false;
            useSyncCheckbox.disabled = false;
            
            // Show migrate button if there are cards
            if (this.cards.length > 0) {
                migrateBtn.style.display = 'block';
            }
        } else {
            storageStatus.textContent = 'Local Storage Only - Chrome Sync not available';
            useSyncCheckbox.checked = false;
            useSyncCheckbox.disabled = true;
        }
    }

    openSettings() {
        document.getElementById('settingsModal').classList.add('show');
        this.initSettings();
    }

    closeSettings() {
        document.getElementById('settingsModal').classList.remove('show');
    }

    async handleSyncToggle(e) {
        const enabled = e.target.checked;
        
        if (enabled) {
            const result = await this.storage.migrateToSync();
            if (result.success) {
                this.showToast(result.message);
                this.updateSyncStatus();
                this.initSettings();
            } else {
                this.showToast(result.message, 'error');
                e.target.checked = false;
            }
        } else {
            await this.storage.setStoragePreferences({ useSync: false });
            this.showToast('Switched to local storage');
            this.updateSyncStatus();
            this.initSettings();
        }
    }

    async migrateToSync() {
        const result = await this.storage.migrateToSync();
        if (result.success) {
            this.showToast(result.message);
            this.updateSyncStatus();
            this.initSettings();
        } else {
            this.showToast(result.message, 'error');
        }
    }

    async handleStorageChange() {
        // Reload cards when storage changes from another device
        await this.loadCards();
        this.renderCards();
        this.updateSyncStatus();
    }

    formatBytes(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    async exportCards() {
        if (this.cards.length === 0) {
            this.showToast('No cards to export', 'error');
            return;
        }

        const dataStr = JSON.stringify(this.cards, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `cards_backup_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
        this.showToast('Cards exported successfully!');
    }

    async importCards() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            try {
                const text = await file.text();
                const importedCards = JSON.parse(text);
                
                if (!Array.isArray(importedCards)) {
                    throw new Error('Invalid file format');
                }
                
                // Merge with existing cards (avoid duplicates)
                const existingIds = new Set(this.cards.map(c => c.id));
                const newCards = importedCards.filter(c => !existingIds.has(c.id));
                
                this.cards = [...this.cards, ...newCards];
                await this.saveCards();
                this.renderCards();
                
                this.showToast(`Imported ${newCards.length} new cards`);
            } catch (error) {
                this.showToast('Failed to import cards', 'error');
            }
        });
        
        input.click();
    }

    async clearAllData() {
        if (confirm('Are you sure you want to delete ALL cards? This cannot be undone!')) {
            if (confirm('This will permanently delete all your saved cards. Are you absolutely sure?')) {
                this.cards = [];
                await this.storage.clearAllData();
                this.renderCards();
                this.showToast('All data cleared');
                this.updateSyncStatus();
                this.initSettings();
            }
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new CardManager();
});