class StorageService {
    constructor() {
        this.crypto = new CryptoService();
        this.storageType = 'sync'; // 'sync' or 'local'
        this.SYNC_CHUNK_SIZE = 8000; // 8KB per item limit for sync storage
        this.SYNC_TOTAL_SIZE = 100000; // 100KB total limit
        this.initialized = false;
    }

    async init() {
        if (this.initialized) return;
        
        // Check if sync is available and user is signed in
        const syncAvailable = await this.checkSyncAvailability();
        
        // Load user preference
        const prefs = await this.getStoragePreferences();
        this.storageType = (syncAvailable && prefs.useSync !== false) ? 'sync' : 'local';
        
        this.initialized = true;
        return this.storageType;
    }

    async checkSyncAvailability() {
        try {
            // Test if sync storage is available by trying to use it
            await chrome.storage.sync.getBytesInUse();
            
            // Try to set a test value to confirm sync works
            await chrome.storage.sync.set({ '_test_sync': true });
            await chrome.storage.sync.remove('_test_sync');
            
            return true;
        } catch (error) {
            console.log('Sync storage not available:', error);
            return false;
        }
    }

    async getStoragePreferences() {
        try {
            const result = await chrome.storage.local.get(['storagePreferences']);
            return result.storagePreferences || {};
        } catch (error) {
            return {};
        }
    }

    async setStoragePreferences(prefs) {
        await chrome.storage.local.set({ storagePreferences: prefs });
        this.storageType = prefs.useSync ? 'sync' : 'local';
    }

    getStorage() {
        return chrome.storage[this.storageType];
    }

    async saveCards(cards) {
        await this.init();
        
        // Encrypt sensitive fields
        const encryptedCards = cards.map(card => this.crypto.encryptSensitiveFields(card));
        
        if (this.storageType === 'sync') {
            return this.saveSyncCards(encryptedCards);
        } else {
            return this.saveLocalCards(encryptedCards);
        }
    }

    async saveSyncCards(cards) {
        // Clear old chunks first
        const storage = chrome.storage.sync;
        const oldKeys = await storage.get(null);
        const cardChunkKeys = Object.keys(oldKeys).filter(key => key.startsWith('cards_chunk_'));
        if (cardChunkKeys.length > 0) {
            await storage.remove(cardChunkKeys);
        }

        // Calculate chunks
        const chunks = this.chunkCards(cards);
        const dataToSave = {};
        
        // Save metadata
        dataToSave['cards_meta'] = {
            version: 2,
            chunks: chunks.length,
            totalCards: cards.length,
            lastSync: new Date().toISOString()
        };

        // Save chunks
        chunks.forEach((chunk, index) => {
            dataToSave[`cards_chunk_${index}`] = chunk;
        });

        // Check size limits
        const totalSize = JSON.stringify(dataToSave).length;
        if (totalSize > this.SYNC_TOTAL_SIZE) {
            throw new Error('Data exceeds sync storage limit. Please reduce the number of cards or use local storage.');
        }

        await storage.set(dataToSave);
        
        // Also save a backup to local storage
        await this.saveLocalCards(cards, true);
    }

    async saveLocalCards(cards, isBackup = false) {
        const key = isBackup ? 'cards_backup' : 'cards';
        await chrome.storage.local.set({ 
            [key]: cards,
            lastModified: new Date().toISOString()
        });
    }

    chunkCards(cards) {
        const chunks = [];
        let currentChunk = [];
        let currentSize = 0;

        for (const card of cards) {
            const cardString = JSON.stringify(card);
            const cardSize = cardString.length;

            if (currentSize + cardSize > this.SYNC_CHUNK_SIZE && currentChunk.length > 0) {
                chunks.push(currentChunk);
                currentChunk = [];
                currentSize = 0;
            }

            currentChunk.push(card);
            currentSize += cardSize;
        }

        if (currentChunk.length > 0) {
            chunks.push(currentChunk);
        }

        return chunks;
    }

    async loadCards() {
        await this.init();
        
        let cards = [];
        
        if (this.storageType === 'sync') {
            cards = await this.loadSyncCards();
            if (cards.length === 0) {
                // Try to load from local backup
                cards = await this.loadLocalCards();
            }
        } else {
            cards = await this.loadLocalCards();
        }

        // Decrypt sensitive fields
        return cards.map(card => this.crypto.decryptSensitiveFields(card));
    }

    async loadSyncCards() {
        try {
            const storage = chrome.storage.sync;
            const data = await storage.get(null);
            
            // Check for new format
            if (data.cards_meta && data.cards_meta.version === 2) {
                const chunks = [];
                for (let i = 0; i < data.cards_meta.chunks; i++) {
                    const chunk = data[`cards_chunk_${i}`];
                    if (chunk) {
                        chunks.push(...chunk);
                    }
                }
                return chunks;
            }
            
            // Legacy format
            if (data.cards) {
                return data.cards;
            }
            
            return [];
        } catch (error) {
            console.error('Failed to load sync cards:', error);
            return [];
        }
    }

    async loadLocalCards() {
        try {
            const result = await chrome.storage.local.get(['cards']);
            return result.cards || [];
        } catch (error) {
            console.error('Failed to load local cards:', error);
            return [];
        }
    }

    async migrateToSync() {
        // Load local cards
        const localCards = await this.loadLocalCards();
        if (localCards.length === 0) {
            return { success: true, message: 'No cards to migrate' };
        }

        // Check sync availability
        const syncAvailable = await this.checkSyncAvailability();
        if (!syncAvailable) {
            return { success: false, message: 'Sync not available. Please sign in to Chrome.' };
        }

        try {
            // Set preference to use sync
            await this.setStoragePreferences({ useSync: true });
            
            // Save cards to sync
            await this.saveCards(localCards);
            
            return { 
                success: true, 
                message: `Successfully migrated ${localCards.length} cards to sync storage` 
            };
        } catch (error) {
            // Rollback preference
            await this.setStoragePreferences({ useSync: false });
            return { 
                success: false, 
                message: error.message || 'Migration failed' 
            };
        }
    }

    async getStorageInfo() {
        await this.init();
        
        const info = {
            type: this.storageType,
            syncAvailable: await this.checkSyncAvailability()
        };

        if (this.storageType === 'sync') {
            const bytesInUse = await chrome.storage.sync.getBytesInUse();
            info.bytesInUse = bytesInUse;
            info.bytesRemaining = this.SYNC_TOTAL_SIZE - bytesInUse;
            info.percentUsed = Math.round((bytesInUse / this.SYNC_TOTAL_SIZE) * 100);
        } else {
            const bytesInUse = await chrome.storage.local.getBytesInUse();
            info.bytesInUse = bytesInUse;
        }

        return info;
    }

    async clearAllData() {
        await chrome.storage.sync.clear();
        await chrome.storage.local.clear();
    }
}