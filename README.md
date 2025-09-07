# SecureCards - Chrome Extension

A secure, privacy-focused Chrome extension for managing your credit and debit cards locally on your device.

## Features

- 🔒 **100% Local Storage** - All data stays on your device, encrypted by Chrome
- 📋 **One-Click Copy** - Click any card detail to instantly copy to clipboard
- 📁 **Smart Categories** - Organize cards into Personal, Business, Family, and Backup
- 💳 **Complete Card Management** - Store card numbers, expiry, CVV, cardholder name, billing address, and notes
- 🎨 **Clean Interface** - Simple, intuitive design with no learning curve
- ✏️ **Full CRUD Operations** - Add, edit, and delete cards easily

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

## Security

- **No Internet Connection** - The extension never makes network requests
- **Chrome Encryption** - Data is encrypted using Chrome's built-in storage encryption
- **No Dependencies** - Pure JavaScript with no external libraries
- **No Tracking** - Zero analytics or telemetry
- **Local Only** - Data never leaves your device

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
└── icons/            # Extension icons
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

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