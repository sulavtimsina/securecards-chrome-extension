class CryptoService {
    constructor() {
        this.algorithm = 'AES-GCM';
        this.keyCache = null;
    }

    async getKey() {
        if (this.keyCache) return this.keyCache;
        
        try {
            const identity = await this.getUserIdentity();
            const encoder = new TextEncoder();
            const keyMaterial = await crypto.subtle.importKey(
                'raw',
                encoder.encode(identity),
                { name: 'PBKDF2' },
                false,
                ['deriveBits', 'deriveKey']
            );

            this.keyCache = await crypto.subtle.deriveKey(
                {
                    name: 'PBKDF2',
                    salt: encoder.encode('SecureCards2024'),
                    iterations: 100000,
                    hash: 'SHA-256'
                },
                keyMaterial,
                { name: this.algorithm, length: 256 },
                true,
                ['encrypt', 'decrypt']
            );

            return this.keyCache;
        } catch (error) {
            console.error('Key generation failed:', error);
            return this.getFallbackKey();
        }
    }

    async getFallbackKey() {
        const encoder = new TextEncoder();
        const keyMaterial = await crypto.subtle.importKey(
            'raw',
            encoder.encode('LocalSecureCardsKey2024'),
            { name: 'PBKDF2' },
            false,
            ['deriveBits', 'deriveKey']
        );

        return await crypto.subtle.deriveKey(
            {
                name: 'PBKDF2',
                salt: encoder.encode('SecureCards2024'),
                iterations: 100000,
                hash: 'SHA-256'
            },
            keyMaterial,
            { name: this.algorithm, length: 256 },
            true,
            ['encrypt', 'decrypt']
        );
    }

    async getUserIdentity() {
        try {
            // Try to get a unique identifier from Chrome sync storage
            const result = await chrome.storage.sync.get(['_user_identity']);
            if (result._user_identity) {
                return result._user_identity;
            }
            
            // Generate a unique identifier and store it
            const identity = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            await chrome.storage.sync.set({ '_user_identity': identity });
            return identity;
        } catch (error) {
            // Fallback to local storage if sync is not available
            try {
                const result = await chrome.storage.local.get(['_local_identity']);
                if (result._local_identity) {
                    return result._local_identity;
                }
                
                const identity = 'local_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                await chrome.storage.local.set({ '_local_identity': identity });
                return identity;
            } catch {
                return 'DefaultUser';
            }
        }
    }

    async encrypt(data) {
        try {
            const key = await this.getKey();
            const encoder = new TextEncoder();
            const iv = crypto.getRandomValues(new Uint8Array(12));
            
            const encryptedData = await crypto.subtle.encrypt(
                { name: this.algorithm, iv: iv },
                key,
                encoder.encode(JSON.stringify(data))
            );

            const combined = new Uint8Array(iv.length + encryptedData.byteLength);
            combined.set(iv, 0);
            combined.set(new Uint8Array(encryptedData), iv.length);
            
            return this.arrayBufferToBase64(combined.buffer);
        } catch (error) {
            console.error('Encryption failed:', error);
            return JSON.stringify(data);
        }
    }

    async decrypt(encryptedString) {
        try {
            const key = await this.getKey();
            const combined = this.base64ToArrayBuffer(encryptedString);
            const combinedArray = new Uint8Array(combined);
            
            const iv = combinedArray.slice(0, 12);
            const encryptedData = combinedArray.slice(12);
            
            const decryptedData = await crypto.subtle.decrypt(
                { name: this.algorithm, iv: iv },
                key,
                encryptedData
            );
            
            const decoder = new TextDecoder();
            return JSON.parse(decoder.decode(decryptedData));
        } catch (error) {
            console.error('Decryption failed:', error);
            try {
                return JSON.parse(encryptedString);
            } catch {
                return encryptedString;
            }
        }
    }

    arrayBufferToBase64(buffer) {
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
    }

    base64ToArrayBuffer(base64) {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes.buffer;
    }

    encryptSensitiveFields(card) {
        const sensitiveFields = ['number', 'cvv'];
        const encryptedCard = { ...card };
        
        for (const field of sensitiveFields) {
            if (encryptedCard[field]) {
                encryptedCard[field] = btoa(encryptedCard[field]);
            }
        }
        
        return encryptedCard;
    }

    decryptSensitiveFields(card) {
        const sensitiveFields = ['number', 'cvv'];
        const decryptedCard = { ...card };
        
        for (const field of sensitiveFields) {
            if (decryptedCard[field]) {
                try {
                    decryptedCard[field] = atob(decryptedCard[field]);
                } catch {
                    // Already decrypted or invalid
                }
            }
        }
        
        return decryptedCard;
    }
}