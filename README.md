# SecureCards - Chrome Extension

A secure, privacy-focused Chrome extension for managing your credit and debit cards with automatic cloud sync across all your Chrome browsers.

## ✨ What's New in v2.0

- ☁️ **Automatic Cloud Sync** - Cards sync across all your Chrome browsers instantly
- 🔐 **Enhanced Security** - Additional encryption layer for sensitive data
- 🔄 **Zero Setup Sync** - Just sign in to Chrome, no configuration needed
- 📤 **Import/Export** - Backup and restore your cards anytime
- ⚙️ **Storage Settings** - Choose between local or cloud storage

## Features

- ☁️ **Cloud Sync** - Automatic sync across all Chrome browsers (NEW!)
- 🔒 **Double Encryption** - Chrome encryption + custom encryption layer
- 📋 **One-Click Copy** - Click any card detail to instantly copy to clipboard
- 📁 **Smart Categories** - Organize cards into Personal, Business, Family, and Backup
- 💳 **Complete Card Management** - Store card numbers, expiry, CVV, cardholder name, billing address, and notes
- 🎨 **Clean Interface** - Simple, intuitive design with no learning curve
- ✏️ **Full CRUD Operations** - Add, edit, and delete cards easily
- 💾 **Flexible Storage** - Choose between local-only or cloud sync

## Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/sulavtimsina/securecards-chrome-extension.git
   ```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable **Developer Mode** (toggle in the top right corner)

4. Click **Load unpacked**

5. Select the `card-manager` folder from the cloned repository

6. The extension will appear in your extensions bar (puzzle piece icon)

## Usage

### Basic Usage
1. Click the SecureCards extension icon in Chrome
2. Click **+ Add Card** to add your first card
3. Fill in the card details:
   - Card Name (e.g., "Chase Sapphire")
   - Card Number
   - Expiry Date (MM/YY)
   - CVV
   - Cardholder Name (optional)
   - Category
   - Billing Address (optional)
   - Notes (optional)
4. Click on any card detail to copy it to your clipboard
5. Use category tabs to filter your cards
6. Edit or delete cards using the action buttons

### Cloud Sync Setup (Automatic!)
1. **Sign in to Chrome** with your Google account
2. **That's it!** Your cards automatically sync across all devices
3. Look for the ☁️ icon in the header - it shows sync is active
4. Install the extension on another Chrome browser to see your cards appear instantly

### Managing Storage
1. Click the ⚙️ settings icon
2. Toggle **Cloud Sync** on/off as needed
3. View storage usage and limits
4. Export cards for backup
5. Import cards from backup files

## Security

- **Double Encryption** - Chrome's built-in encryption + custom AES-256 encryption
- **Zero Knowledge** - Even with sync, only you can decrypt your data
- **No External APIs** - Uses only Chrome's native sync, no third-party services
- **No Dependencies** - Pure JavaScript with no external libraries
- **No Tracking** - Zero analytics or telemetry
- **Your Choice** - Switch between local-only or sync mode anytime

## Privacy

This extension is designed with privacy as the top priority:
- All card data is stored locally on your device
- No cloud sync or backup (by design)
- No third-party services
- No data collection or analytics
- Open source for full transparency

## File Structure

```
card-manager/
├── manifest.json       # Chrome extension configuration
├── popup.html         # Main UI interface
├── popup.js          # Application logic
├── popup.css         # Styling
├── storage.js        # Storage service with sync/local support
├── crypto.js         # Encryption utilities
└── icons/            # Extension icons
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

## Cloud Sync Details

### How It Works
- **Chrome Sync Storage API** - Uses Google's built-in sync infrastructure
- **Automatic Sync** - Changes sync within seconds across devices
- **Conflict Resolution** - Last write wins with automatic merge
- **Storage Limits** - 100KB total (approximately 150-200 cards)
- **Chunking** - Large datasets split into 8KB chunks automatically

### Requirements
- Chrome browser signed in with Google account
- Internet connection (works offline, syncs when connected)
- Same Google account on all devices

## Development

### Prerequisites
- Chrome browser
- Basic knowledge of Chrome extensions

### Local Development
1. Make your changes to the code
2. Go to `chrome://extensions/`
3. Click the refresh icon on the extension card
4. Test your changes

### Building from Source
No build process required! This is a vanilla JavaScript extension that runs directly in Chrome.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - feel free to use this code for your own projects.

## Disclaimer

This extension is for personal use only. Always follow security best practices:
- Use this extension on your personal devices only
- Keep your device password-protected
- Regular backups of your data are recommended
- Never share your device with untrusted users while the extension contains sensitive data

## Author

Created by [Sulav Timsina](https://github.com/sulavtimsina)

---

**Note**: This extension stores sensitive financial information. While it uses Chrome's encrypted storage, please ensure you understand the security implications before use.