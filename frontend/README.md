# Receipt Analyzer

A modern Angular application to analyze receipt photos, store items, and search by product name.

## Features

- **Add Receipts**: Upload receipt text (simulated OCR) with shop name and date
- **Auto-Parse**: Extract item names and prices from formatted lines (e.g., "Milk | 3.85")
- **Search**: Find products by name and view all matching receipts with dates, prices, and shops
- **Persistent Storage**: Uses browser localStorage to save receipts
- **Delete**: Remove receipts individually

## Tech Stack

- Angular 20+ (standalone components)
- TypeScript 5.6+
- Signals for state management
- Reactive forms
- WCAG AA accessible

## Setup

```bash
cd frontend
npm install --legacy-peer-deps
npm start
```

Open http://localhost:4200

## Usage

1. **Add Receipt**:
   - Enter shop name
   - Select date
   - Paste receipt text (format: `item | price` per line)
   - Click "Analyze and Save"

2. **Search**:
   - Enter product name
   - Click "Find"
   - View matching receipts with details

3. **View All**: Scroll to see all stored receipts

## Future Enhancements

- Real OCR via Tesseract.js or Azure Cognitive Services
- Image upload and preview
- Receipt image storage
- Export to CSV/JSON
- Category tagging
- Statistics dashboard
