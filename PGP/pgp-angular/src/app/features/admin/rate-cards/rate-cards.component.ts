import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProposalService } from '../../../core/services/proposal.service';
import { RateCardEntry } from '../../../core/models/proposal.model';

@Component({
  selector: 'app-rate-cards',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './rate-cards.component.html',
  styleUrls: ['./rate-cards.component.scss']
})
export class RateCardsComponent implements OnInit {

  rateCards   = signal<RateCardEntry[]>([]);
  loading     = signal(true);
  saving      = signal(false);
  deleting    = signal<number | null>(null);

  error       = signal('');
  success     = signal('');

  // Form fields
  roleName    = signal('');
  monthlyRate = signal<number | null>(null);

  /** null = add mode; set to roleId when editing */
  editingId   = signal<number | null>(null);

  // Exchange rate mirror of the backend constant
  private readonly usdToInr = 94.50;

  constructor(private proposalSvc: ProposalService) {}

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.proposalSvc.getRateCards().subscribe({
      next: list => { this.rateCards.set(list); this.loading.set(false); },
      error: ()   => { this.error.set('Failed to load rate cards.'); this.loading.set(false); }
    });
  }

  // ── Form actions ──────────────────────────────────────────────────────────

  startEdit(card: RateCardEntry): void {
    this.editingId.set(card.id);
    this.roleName.set(card.roleName);
    this.monthlyRate.set(card.monthlyRate);
    this.error.set('');
    this.success.set('');
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.resetForm();
  }

  save(): void {
    const name = this.roleName().trim();
    const rate = this.monthlyRate();

    if (!name) { this.error.set('Role name is required.'); return; }
    if (!rate || rate <= 0) { this.error.set('Monthly rate must be a positive number.'); return; }

    this.saving.set(true);
    this.error.set('');
    this.success.set('');

    const id = this.editingId();

    if (id !== null) {
      // Update existing
      this.proposalSvc.updateRateCard(id, rate).subscribe({
        next: () => {
          this.rateCards.update(list =>
            list.map(c => c.id === id ? { ...c, monthlyRate: rate } : c)
          );
          this.success.set(`Rate for "${name}" updated successfully.`);
          this.saving.set(false);
          this.cancelEdit();
        },
        error: (e) => {
          this.error.set(e.error?.message ?? 'Update failed. Please try again.');
          this.saving.set(false);
        }
      });
    } else {
      // Create new
      this.proposalSvc.createRateCard(name, rate).subscribe({
        next: (created) => {
          console.log(" createRateCard api is called");
          this.rateCards.update(list => [...list, created]);
          this.success.set(`Role "${name}" added successfully.`);
          this.saving.set(false);
          this.resetForm();
        },
        error: (e) => {
          this.error.set(e.error?.message ?? 'Create failed. Please try again.');
          this.saving.set(false);
        }
      });
    }
  }

  delete(card: RateCardEntry): void {
    if (!confirm(`Delete role "${card.roleName}"? This will also remove its rate card.`)) return;
    this.deleting.set(card.id);
    this.error.set('');
    this.success.set('');

    this.proposalSvc.deleteRateCard(card.id).subscribe({
      next: () => {
        this.rateCards.update(list => list.filter(c => c.id !== card.id));
        this.success.set(`Role "${card.roleName}" deleted.`);
        this.deleting.set(null);
        if (this.editingId() === card.id) this.cancelEdit();
      },
      error: (e) => {
        this.error.set(e.error?.message ?? 'Delete failed.');
        this.deleting.set(null);
      }
    });
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  private resetForm(): void {
    this.roleName.set('');
    this.monthlyRate.set(null);
    this.editingId.set(null);
  }

  get isEditMode(): boolean { return this.editingId() !== null; }

  /** Derived hourly rate in INR (monthly ÷ 160 working hours) */
  toHourlyInr(monthly: number): string {
    return (monthly / 160).toFixed(2);
  }

  /** Derived hourly rate in USD */
  toHourlyUsd(monthly: number): string {
    return (monthly / 160 / this.usdToInr).toFixed(2);
  }

  formatInr(n: number): string {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(n);
  }
}
