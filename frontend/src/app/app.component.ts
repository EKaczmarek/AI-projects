import { Component, signal, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReceiptService } from './services/receipt.service';
import { LLMService } from './services/llm.service';
import { SearchResult } from './models/receipt.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container">
      <h1>Receipt Analyzer</h1>

      @if (showAlert()) {
        <div [class]="'alert alert-' + alertType()">
          {{ alertMessage() }}
        </div>
      }

      <div class="card">
        <h2>Add Receipt via Photo</h2>

        <label for="receipt-photo">Select receipt photo(s):</label>
        <input 
          id="receipt-photo" 
          type="file" 
          accept="image/*"
          multiple
          (change)="onPhotosSelected($event)" 
        />

        @if (selectedPhotos().length > 0) {
          <div style="margin-top: 1rem; margin-bottom: 1rem;">
            <p style="margin: 0.5rem 0;"><strong>{{ selectedPhotos().length }} file(s) selected:</strong></p>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 0.5rem;">
              @for (preview of photoPreviews(); track preview.name) {
                <div style="border: 1px solid #ccc; border-radius: 4px; overflow: hidden;">
                  <img 
                    [src]="preview.url" 
                    style="width: 100%; height: 120px; object-fit: cover;" 
                    [alt]="preview.name"
                  />
                  <p style="margin: 0.25rem; font-size: 0.8rem; padding: 0.25rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">{{ preview.name }}</p>
                </div>
              }
            </div>
          </div>
        }

        <button 
          (click)="onAnalyzeReceipts()" 
          [disabled]="isAnalyzing() || selectedPhotos().length === 0"
          type="button"
        >
          {{ isAnalyzing() ? 'Analyzing...' : 'Analyze All Receipts' }}
        </button>
      </div>

      <div class="card">
        <h2>Search by product name</h2>
        <label for="search-term">Product name:</label>
        <input id="search-term" type="text" [(ngModel)]="searchTerm" placeholder="e.g. milk" />
        <button (click)="onSearch()" type="button">Find</button>

        @if (searchTerm() && searchResults().length > 0) {
          <h3>{{ searchResults().length }} matching receipt(s)</h3>
          <ul>
            @for (result of searchResults(); track result.receipt.id) {
              <li>
                <strong>{{ result.receipt.shop }}</strong> — {{ result.receipt.date }}<br />
                <small>Found:</small>
                @for (item of result.matchingItems; track item.name) {
                  <div style="margin-left: 1rem;">{{ item.name }} — £{{ item.price | number:'1.2-2' }}</div>
                }
              </li>
            }
          </ul>
        } @else if (searchTerm() && searchResults().length === 0) {
          <p style="color: #666;">No matching items found.</p>
        }
      </div>

      <div class="card">
        <h2>All Receipts ({{ receiptService.receiptCount() }})</h2>
        @if (receiptService.receipts().length > 0) {
          @for (receipt of receiptService.receipts(); track receipt.id) {
            <div style="margin-bottom: 1rem; padding-bottom: 1rem; border-bottom: 1px solid #eee;">
              <p style="margin: 0.5rem 0;">
                <strong>{{ receipt.shop }}</strong> — {{ receipt.date }}
                <button (click)="onDeleteReceipt(receipt.id)" style="float: right; padding: 0.25rem 0.5rem; font-size: 0.9rem;" type="button">Delete</button>
              </p>
              <ul style="margin: 0.5rem 0; padding-left: 1.5rem;">
                @for (item of receipt.items; track item.name) {
                  <li>{{ item.name }} — £{{ item.price | number:'1.2-2' }}</li>
                }
              </ul>
            </div>
          }
        } @else {
          <p style="color: #999;">No receipts yet. Add one above.</p>
        }
      </div>
    </div>
  `,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
  receiptService = inject(ReceiptService);
  private llmService = inject(LLMService);

  selectedPhotos = signal<File[]>([]);
  photoPreviews = signal<{ name: string; url: string }[]>([]);
  searchTerm = signal('');
  searchResults = signal<SearchResult[]>([]);
  isAnalyzing = signal(false);
  processedCount = signal(0);
  totalToProcess = signal(0);

  showAlert = signal(false);
  alertMessage = signal('');
  alertType = signal('success');

  onPhotosSelected(event: Event): void {
    const target = event.target as HTMLInputElement;
    const files = Array.from(target.files || []);
    
    if (!files.length) return;

    const validFiles: File[] = [];
    const previews: { name: string; url: string }[] = [];

    let loadedCount = 0;
    const totalFiles = files.length;

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        this.showAlertMessage(`Skipped ${file.name} - not an image.`, 'error');
        continue;
      }

      validFiles.push(file);

      const reader = new FileReader();
      reader.onload = (e) => {
        previews.push({
          name: file.name,
          url: e.target?.result as string
        });
        loadedCount++;
        if (loadedCount === totalFiles) {
          this.photoPreviews.set(previews);
        }
      };
      reader.readAsDataURL(file);
    }

    this.selectedPhotos.set(validFiles);
  }

  async onAnalyzeReceipts(): Promise<void> {
    const files = this.selectedPhotos();
    if (!files.length) {
      this.showAlertMessage('Please select photos first.', 'error');
      return;
    }

    this.isAnalyzing.set(true);
    this.totalToProcess.set(files.length);
    this.processedCount.set(0);

    let successCount = 0;
    let failureCount = 0;

    for (const file of files) {
      try {
        const base64 = await this.fileToBase64(file);
        const result = await new Promise<any>((resolve, reject) => {
          this.llmService.analyzeReceiptImage(base64).subscribe({
            next: resolve,
            error: reject
          });
        });

        const receipt = {
          id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
          date: result.date || new Date().toISOString().split('T')[0],
          shop: result.shop || 'Unknown Shop',
          items: result.items || [],
          createdAt: new Date().toISOString()
        };

        if (receipt.items.length > 0) {
          await this.receiptService.addReceipt(receipt);
          successCount++;
        } else {
          failureCount++;
        }
      } catch (error) {
        console.error(`Failed to analyze ${file.name}:`, error);
        failureCount++;
      }

      this.processedCount.set(this.processedCount() + 1);
    }

    const message = `Processed: ${successCount} successful, ${failureCount} failed`;
    this.showAlertMessage(message, failureCount === 0 ? 'success' : 'error');

    this.selectedPhotos.set([]);
    this.photoPreviews.set([]);
    this.searchTerm.set('');
    this.searchResults.set([]);
    this.isAnalyzing.set(false);
  }

  onSearch(): void {
    this.searchResults.set(this.receiptService.findByProductName(this.searchTerm()));
  }

  async onDeleteReceipt(id: string): Promise<void> {
    if (confirm('Delete this receipt?')) {
      try {
        await this.receiptService.deleteReceipt(id);
        this.showAlertMessage('Receipt deleted.', 'success');
        this.onSearch();
      } catch (error) {
        this.showAlertMessage('Failed to delete receipt.', 'error');
      }
    }
  }

  private fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  private showAlertMessage(message: string, type: 'success' | 'error'): void {
    this.alertMessage.set(message);
    this.alertType.set(type);
    this.showAlert.set(true);
    setTimeout(() => this.showAlert.set(false), 4000);
  }
}
