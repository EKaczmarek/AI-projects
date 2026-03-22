import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ReceiptAnalysisResult {
  shop: string;
  date: string;
  items: { name: string; price: number }[];
}

@Injectable({ providedIn: 'root' })
export class LLMService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = '/api/llm';

  analyzeReceiptImage(base64Image: string): Observable<ReceiptAnalysisResult> {
    return this.http.post<ReceiptAnalysisResult>(`${this.apiBase}/analyze-receipt`, {
      image: base64Image
    });
  }
}
