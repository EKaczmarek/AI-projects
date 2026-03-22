import { Injectable, inject } from '@angular/core';
import { signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Receipt, ReceiptItem, SearchResult } from '../models/receipt.model';
import { Observable, firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ReceiptService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = '/api/receipts';
  private receiptsSignal = signal<Receipt[]>([]);

  readonly receipts = this.receiptsSignal.asReadonly();
  readonly receiptCount = computed(() => this.receipts().length);

  constructor() {
    this.loadAll();
  }

  private loadAll(): void {
    this.http.get<Receipt[]>(this.apiBase).subscribe({
      next: (data) => this.receiptsSignal.set(data),
      error: (err) => console.error('Failed to load receipts:', err)
    });
  }

  async addReceipt(receipt: Receipt): Promise<void> {
    try {
      const created = await firstValueFrom(
        this.http.post<Receipt>(this.apiBase, receipt)
      );
      this.receiptsSignal.update(receipts => [created, ...receipts]);
    } catch (error) {
      console.error('Failed to add receipt:', error);
      throw error;
    }
  }

  findByProductName(searchTerm: string): SearchResult[] {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return [];

    return this.receipts()
      .map(receipt => ({
        receipt,
        matchingItems: receipt.items.filter(item =>
          item.name.toLowerCase().includes(term)
        )
      }))
      .filter(result => result.matchingItems.length > 0);
  }

  async deleteReceipt(id: string): Promise<void> {
    try {
      await firstValueFrom(this.http.delete(`${this.apiBase}/${id}`));
      this.receiptsSignal.update(receipts =>
        receipts.filter(r => r.id !== id)
      );
    } catch (error) {
      console.error('Failed to delete receipt:', error);
      throw error;
    }
  }
}
