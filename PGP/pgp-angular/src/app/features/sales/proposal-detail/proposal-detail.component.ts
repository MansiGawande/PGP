import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ProposalService } from '../../../core/services/proposal.service';
import { ProposalExportService } from '../../../core/services/proposal-export.service';
import {
  ProposalResponse, ProposalDocument, GenerationResult,
  ProposalVersion, FinalProposalDocument, libraryForFileType
} from '../../../core/models/proposal.model';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environment';

type ActiveTab = 'details' | 'analysis' | 'proposal';

const SECTIONS = [
  'ExecutiveSummary', 'ProblemStatement', 'ProposedSolution',
  'ScopeOfWork', 'OutOfScope', 'Deliverables', 'Assumptions', 'Terms'
] as const;
type SectionName = typeof SECTIONS[number];

@Component({
  selector: 'app-proposal-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './proposal-detail.component.html',
  styleUrls: ['./proposal-detail.component.scss']
})
export class ProposalDetailComponent implements OnInit {
  proposal         = signal<ProposalResponse | null>(null);
  documents        = signal<ProposalDocument[]>([]);
  generationResult = signal<GenerationResult | null>(null);
  latestVersion    = signal<ProposalVersion | null>(null);
  versionHistory   = signal<ProposalVersion[]>([]);

  loading          = signal(true);
  docsLoading      = signal(true);
  generating       = signal(false);      // requirement analysis
  generatingFinal  = signal(false);      // final proposal
  generateError    = signal('');
  finalError       = signal('');

  activeTab        = signal<ActiveTab>('details');
  expandedDocId    = signal<number | null>(null);
  regenSection     = signal<SectionName | null>(null);
  editingSection   = signal<SectionName | null>(null);
  editDraft        = signal('');
  savingEdit       = signal(false);
  downloading      = signal<'pdf' | 'docx' | null>(null);

  readonly sections = SECTIONS;

  get isAdmin()     { return this.auth.currentUser()?.role === 'Admin'; }
  get isArchitect() { return this.auth.currentUser()?.role === 'SolutionArchitect'; }
  get isSalesRep()  { return this.auth.currentUser()?.role === 'SalesRepresentative'; }
  get canAct()      { return (this.isSalesRep || this.isAdmin) && !this.isDraft; }
  get canEdit()     { return (this.isAdmin || this.isArchitect) && !this.isDraft && !!this.latestVersion(); }
  get isDraft()     { return this.proposal()?.isDraft === true; }

  get hasAnalysis() {
    return this.generationResult()?.status === 'Completed';
  }

  get finalDoc(): FinalProposalDocument | undefined {
    return this.latestVersion()?.proposal ?? undefined;
  }

  libraryFor = libraryForFileType;

  /** Backend origin — documents live at /uploads/... served by ASP.NET static files. */
  private readonly backendOrigin = environment.apiUrl.replace('/api', '');

  /** Absolute URL to the backend-served file (for <a href>, <iframe src>, etc.) */
  getFileUrl(fileUrl: string): string {
    if (!fileUrl) return '#';
    return fileUrl.startsWith('http') ? fileUrl : `${this.backendOrigin}${fileUrl}`;
  }

  /** SafeResourceUrl for [src] binding on <iframe> / <object> — bypasses Angular sanitisation. */
  getSafeFileUrl(fileUrl: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(this.getFileUrl(fileUrl));
  }

  /**
   * Microsoft Office Online viewer URL — renders DOCX/XLSX/PPTX in-browser.
   * Requires the file to be publicly accessible (works on production; localhost will 404).
   */
  getOfficeOnlineUrl(fileUrl: string): string {
    const absoluteUrl = this.getFileUrl(fileUrl);
    return `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(absoluteUrl)}`;
  }

  getSafeOfficeOnlineUrl(fileUrl: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(this.getOfficeOnlineUrl(fileUrl));
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private proposalSvc: ProposalService,
    private exportSvc: ProposalExportService,
    private sanitizer: DomSanitizer,
    public  auth: AuthService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) { this.loading.set(false); return; }

    this.proposalSvc.getById(id).subscribe({
      next: p  => {
        if (p.isDraft) {
          this.router.navigate(['/sales/intake', p.id]);
          return;
        }
        this.proposal.set(p);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });

    this.proposalSvc.getDocuments(id).subscribe({
      next: docs => { this.documents.set(docs); this.docsLoading.set(false); },
      error: ()   => this.docsLoading.set(false)
    });

    this.proposalSvc.getGenerationResult(id).subscribe({
      next: r  => this.generationResult.set(r),
      error: () => { /* no analysis yet */ }
    });

    this.proposalSvc.getLatestVersion(id).subscribe({
      next: v  => {
        this.latestVersion.set(v);
        if (v) this.activeTab.set('proposal');
      },
      error: () => { /* no version yet */ }
    });

    this.proposalSvc.getVersions(id).subscribe({
      next: vs => this.versionHistory.set(vs),
      error: () => {}
    });
  }

  // ── Tabs ──────────────────────────────────────────────────────────────────
  setTab(t: ActiveTab) { this.activeTab.set(t); }

  // ── Requirement Analysis ──────────────────────────────────────────────────
  runAnalysis(): void {
    const id = this.proposal()?.id;
    if (!id) return;
    this.generating.set(true);
    this.generateError.set('');
    this.proposalSvc.generateRequirementAnalysis(id).subscribe({
      next: r => { this.generationResult.set(r); this.generating.set(false); },
      error: (e: HttpErrorResponse) => {
        this.generateError.set(e.error?.message ?? 'Analysis failed.');
        this.generating.set(false);
      }
    });
  }

  // ── Final Proposal Generation ─────────────────────────────────────────────
  generateFinal(): void {
    const id = this.proposal()?.id;
    if (!id) return;
    this.generatingFinal.set(true);
    this.finalError.set('');
    this.proposalSvc.generateFinalProposal(id).subscribe({
      next: v  => this.onVersionReceived(v),
      error: (e: HttpErrorResponse) => {
        this.finalError.set(e.error?.message ?? 'Final proposal generation failed.');
        this.generatingFinal.set(false);
      }
    });
  }

  // ── FR-18: Manual section edit ────────────────────────────────────────────
  isManuallyEdited(section: string): boolean {
    const edited = this.finalDoc?.manuallyEditedSections ?? [];
    return edited.some(s => s.toLowerCase() === section.toLowerCase());
  }

  isListSection(section: SectionName): boolean {
    return section === 'ScopeOfWork' || section === 'OutOfScope' || section === 'Assumptions';
  }

  isDeliverablesSection(section: SectionName): boolean {
    return section === 'Deliverables';
  }

  isTextSection(section: SectionName): boolean {
    return !this.isListSection(section) && !this.isDeliverablesSection(section);
  }

  canRegenSection(section: SectionName): boolean {
    return this.canAct && !this.isManuallyEdited(section);
  }

  startEdit(section: SectionName): void {
    const doc = this.finalDoc;
    if (!doc) return;
    this.editingSection.set(section);
    this.finalError.set('');

    if (this.isTextSection(section)) {
      const key = section.charAt(0).toLowerCase() + section.slice(1) as keyof typeof doc;
      this.editDraft.set(String(doc[key] ?? ''));
    } else if (this.isListSection(section)) {
      const key = section.charAt(0).toLowerCase() + section.slice(1) as 'scopeOfWork' | 'outOfScope' | 'assumptions';
      this.editDraft.set((doc[key] ?? []).join('\n'));
    } else {
      this.editDraft.set(
        (doc.deliverables ?? [])
          .map(d => `${d.name} | ${d.description}`)
          .join('\n')
      );
    }
  }

  cancelEdit(): void {
    this.editingSection.set(null);
    this.editDraft.set('');
  }

  saveEdit(section: SectionName): void {
    const id = this.proposal()?.id;
    if (!id || this.savingEdit()) return;

    const draft = this.editDraft().trim();
    if (!draft) {
      this.finalError.set('Section content cannot be empty.');
      return;
    }

    this.savingEdit.set(true);
    this.finalError.set('');

    const payload: { section: string; text?: string; items?: string[]; deliverables?: { name: string; description: string }[] } = {
      section
    };

    if (this.isTextSection(section)) {
      payload.text = draft;
    } else if (this.isListSection(section)) {
      payload.items = draft.split('\n').map(s => s.trim()).filter(Boolean);
      if (payload.items.length === 0) {
        this.finalError.set('Add at least one item.');
        this.savingEdit.set(false);
        return;
      }
    } else {
      payload.deliverables = draft.split('\n')
        .map(line => line.trim())
        .filter(Boolean)
        .map(line => {
          const sep = line.indexOf('|');
          if (sep < 0) return { name: line, description: '' };
          return {
            name:        line.slice(0, sep).trim(),
            description: line.slice(sep + 1).trim()
          };
        });
      if (payload.deliverables.length === 0) {
        this.finalError.set('Add at least one deliverable (Name | Description per line).');
        this.savingEdit.set(false);
        return;
      }
    }

    this.proposalSvc.editSection(id, payload).subscribe({
      next: v => {
        this.onVersionReceived(v);
        this.editingSection.set(null);
        this.editDraft.set('');
        this.savingEdit.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.finalError.set(e.error?.message ?? 'Failed to save section.');
        this.savingEdit.set(false);
      }
    });
  }

  listEditHint(section: SectionName): string {
    if (this.isDeliverablesSection(section)) {
      return 'One deliverable per line: Name | Description';
    }
    return 'One item per line';
  }

  // ── FR-14: Regenerate a single section ───────────────────────────────────
  regenSectionNow(section: SectionName): void {
    const id = this.proposal()?.id;
    if (!id) return;
    this.regenSection.set(section);
    this.finalError.set('');
    this.proposalSvc.regenerateSection(id, section).subscribe({
      next: v  => { this.onVersionReceived(v); this.regenSection.set(null); },
      error: (e: HttpErrorResponse) => {
        this.finalError.set(e.error?.message ?? 'Section regeneration failed.');
        this.regenSection.set(null);
      }
    });
  }

  loadVersion(v: ProposalVersion): void {
    this.latestVersion.set(v);
    this.activeTab.set('proposal');
  }

  private onVersionReceived(v: ProposalVersion): void {
    this.latestVersion.set(v);
    this.versionHistory.update(h => [v, ...h.filter(x => x.id !== v.id)]);
    this.generatingFinal.set(false);
    this.activeTab.set('proposal');
  }

  // ── Documents ─────────────────────────────────────────────────────────────
  toggleDoc(id: number) { this.expandedDocId.set(this.expandedDocId() === id ? null : id); }

  deleteDoc(doc: ProposalDocument): void {
    if (!confirm(`Delete "${doc.fileName}"?`)) return;
    this.proposalSvc.deleteDocument(this.proposal()!.id, doc.id).subscribe({
      next: () => this.documents.update(l => l.filter(d => d.id !== doc.id)),
      error: () => alert('Delete failed.')
    });
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  statusClass(s: string): string {
    switch (s?.toLowerCase()) {
      case 'completed':  return 'badge--completed';
      case 'processing': return 'badge--processing';
      case 'failed':     return 'badge--failed';
      default:           return 'badge--default';
    }
  }
  complexityClass(c: string): string {
    switch (c?.toLowerCase()) {
      case 'high':   return 'complexity--high';
      case 'medium': return 'complexity--medium';
      case 'low':    return 'complexity--low';
      default:       return '';
    }
  }
  readinessColor(n: number) {
    return n >= 75 ? '#16a34a' : n >= 50 ? '#d97706' : '#dc2626';
  }
  formatCurrency(n: number) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(n);
  }
  phaseWidth(weeks: number, total: number) {
    return total > 0 ? Math.max(4, Math.round(weeks / total * 100)) : 4;
  }
  /** Type-safe confidence score lookup (avoids strict-template index signature error). */
  getConf(doc: FinalProposalDocument, section: string): number {
    const val = (doc.confidencePerSection as Record<string, number | undefined>)[section];
    return typeof val === 'number' ? val : 80;
  }

  // ── Export ────────────────────────────────────────────────────────────────
  downloadPdf(doc: FinalProposalDocument): void {
    const p = this.proposal();
    if (!p || this.downloading()) return;
    this.downloading.set('pdf');
    try {
      this.exportSvc.exportToPdf(doc, p);
    } finally {
      this.downloading.set(null);
    }
  }

  async downloadDocx(doc: FinalProposalDocument): Promise<void> {
    const p = this.proposal();
    if (!p || this.downloading()) return;
    this.downloading.set('docx');
    try {
      await this.exportSvc.exportToDocx(doc, p);
    } finally {
      this.downloading.set(null);
    }
  }
}
