import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FinalProposalDocument } from '../../../core/models/proposal.model';

@Component({
  selector: 'app-final-proposal-preview',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './final-proposal-preview.component.html',
  styleUrls: ['./final-proposal-preview.component.scss']
})
export class FinalProposalPreviewComponent {
  @Input({ required: true }) doc!: FinalProposalDocument;
  @Input() versionNumber?: number;

  formatCurrency(value?: number): string {
    if (value == null) return '—';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
  }
}
