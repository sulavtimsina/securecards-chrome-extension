class CardManager {
    constructor() {
        this.cards = [];
        this.currentCategory = 'all';
        this.editingCardId = null;
        this.init();
    }

    async init() {
        await this.loadCards();
        this.setupEventListeners();
        this.renderCards();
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
        const result = await chrome.storage.local.get(['cards']);
        this.cards = result.cards || [];
    }

    async saveCards() {
        await chrome.storage.local.set({ cards: this.cards });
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
}

document.addEventListener('DOMContentLoaded', () => {
    new CardManager();
});