export interface ReceiptItem {
  name: string;
  price: number;
}

export interface Receipt {
  id: string;
  date: string;
  shop: string;
  items: ReceiptItem[];
  createdAt: string;
}

export interface SearchResult {
  receipt: Receipt;
  matchingItems: ReceiptItem[];
}
