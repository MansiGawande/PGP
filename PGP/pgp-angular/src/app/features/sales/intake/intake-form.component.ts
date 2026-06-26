import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ProposalService } from '../../../core/services/proposal.service';
import {
  PROJECT_TYPES, INDUSTRIES, TIMELINES,
  INDUSTRY_VERTICALS, SERVICE_LINES, GEOGRAPHIES,
  ProposalDocument
} from '../../../core/models/proposal.model';

@Component({
  selector: 'app-intake-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './intake-form.component.html',
  styleUrls: ['./intake-form.component.scss']
})
export class IntakeFormComponent implements OnInit {
  readonly projectTypes      = PROJECT_TYPES;
  readonly industries        = INDUSTRIES;
  readonly timelines         = TIMELINES;
  readonly industryVerticals = INDUSTRY_VERTICALS;
  readonly serviceLines      = SERVICE_LINES;
  readonly geographies       = GEOGRAPHIES;

  form!: FormGroup;
  loading   = signal(false);
  saving    = signal(false);
  clearing  = signal(false);
  success   = signal('');
  error     = signal('');
  draftId   = signal<number | null>(null);
  resumingDraft = signal(false);

  savedDocuments = signal<ProposalDocument[]>([]);
  pendingFiles: File[] = [];
  uploadingDocs = signal(false);

  get descLen() { return this.form.get('projectDescription')?.value?.length ?? 0; }

  constructor(
    private fb: FormBuilder,
    private proposalSvc: ProposalService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.buildForm();

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.draftId.set(+id);
      this.loadDraft(+id);
    } else {
      this.tryLoadExistingDraft();
    }
  }

  /** When opening Create Intake without an id, resume the user's latest draft if one exists. */
  private tryLoadExistingDraft(): void {
    this.proposalSvc.getMyDraft().subscribe({
      next: draft => {
        this.draftId.set(draft.id);
        this.resumingDraft.set(true);
        this.loadDraft(draft.id);
      },
      error: () => { /* no draft — show empty form */ }
    });
  }

  private buildForm(): void {
    this.form = this.fb.group({
      projectTitle:        ['', [Validators.required, Validators.maxLength(300)]],
      clientCompanyName:   ['', [Validators.required, Validators.maxLength(200)]],
      clientContactName:   ['', [Validators.required, Validators.maxLength(200)]],
      clientEmail:         ['', [Validators.required, Validators.email, Validators.maxLength(256)]],
      projectType:         ['', Validators.required],
      industry:            ['', Validators.required],
      budgetRange:         [null, [Validators.required, Validators.min(0.01)]],
      timelineExpectation: ['', Validators.required],
      keyDeliverables:     ['', Validators.required],
      techPreferences:     ['', Validators.maxLength(300)],
      projectDescription:  ['', [Validators.required, Validators.minLength(100)]],
      additionalNotes:     [''],
      industryVertical:    [''],
      serviceLine:         [''],
      geography:           ['']
    });
  }

  private loadDraft(id: number): void {
    this.proposalSvc.getById(id).subscribe({
      next: p => {
        if (!p.isDraft) {
          // Not a draft — reset to a blank new form instead of loading it
          this.draftId.set(null);
          this.resumingDraft.set(false);
          return;
        }
        this.form.patchValue({
          projectTitle:        p.projectTitle,
          clientCompanyName:   p.clientCompanyName,
          clientContactName:   p.clientContactName,
          clientEmail:         p.clientEmail,
          projectType:         p.projectType,
          industry:            p.industry,
          budgetRange:         p.budgetRange,
          timelineExpectation: p.timelineExpectation,
          keyDeliverables:     p.keyDeliverables,
          techPreferences:     p.techPreferences,
          projectDescription:  p.projectDescription,
          additionalNotes:     p.additionalNotes,
          industryVertical:    p.industryVertical,
          serviceLine:         p.serviceLine,
          geography:           p.geography
        });
        this.proposalSvc.getDocuments(id).subscribe({
          next: docs => this.savedDocuments.set(docs),
          error: () => this.savedDocuments.set([])
        });
      },
      error: () => this.error.set('Could not load draft.')
    });
  }

  /** Delete the currently loaded draft from the database and reset to a blank form. */
  clearDraft(): void {
    const id = this.draftId();
    if (!id) return;

    this.clearing.set(true);
    this.error.set('');
    this.success.set('');

    this.proposalSvc.deleteDraft(id).subscribe({
      next: () => {
        this.draftId.set(null);
        this.resumingDraft.set(false);
        this.clearing.set(false);
        this.savedDocuments.set([]);
        this.pendingFiles = [];
        this.form.reset();
        this.success.set('Draft cleared. You can start a new intake form.');
      },
      error: (e) => {
        this.clearing.set(false);
        this.error.set(e.error?.message ?? 'Could not clear the draft. Please try again.');
      }
    });
  }

  onFilesAdded(event: Event): void {
    const input = event.target as HTMLInputElement;
    const allowed = ['application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'];
    const files = Array.from(input.files ?? [])
      .filter(f => allowed.includes(f.type) || /\.(pdf|docx|txt)$/i.test(f.name));
    this.pendingFiles = [...this.pendingFiles, ...files];
    input.value = '';
  }

  removeFile(index: number): void {
    this.pendingFiles = this.pendingFiles.filter((_, i) => i !== index);
  }

  saveAsDraft(): void {
    if (!this.form.get('projectTitle')?.value?.trim()) {
      this.error.set('Please enter a project title before saving as draft.');
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.submitForm(true);
  }

  submitForReview(): void {
    this.form.markAllAsTouched();

    const errors: string[] = [];
    const v = this.form.value;
    if (!v.projectTitle?.trim())        errors.push('Project title is required.');
    if (!v.clientCompanyName?.trim())   errors.push('Client company name is required.');
    if (!v.clientContactName?.trim())   errors.push('Client contact name is required.');
    if (!v.clientEmail?.trim())         errors.push('Client email is required.');
    if (!v.projectType?.trim())         errors.push('Project type is required.');
    if (!v.industry?.trim())            errors.push('Industry is required.');
    if (!v.budgetRange || v.budgetRange <= 0) errors.push('A valid budget range is required.');
    if (!v.keyDeliverables?.trim())     errors.push('Key deliverables are required.');
    if (!v.projectDescription?.trim())  errors.push('Project description is required.');
    if ((v.projectDescription?.length ?? 0) < 100) errors.push('Project description must be at least 100 characters.');

    if (errors.length) {
      this.error.set(errors[0]);
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.submitForm(false);
  }

  private submitForm(isDraft: boolean): void {
    const v = this.form.value;
    const payload = {
      isDraft,
      projectTitle:        v.projectTitle,
      clientCompanyName:   v.clientCompanyName  || undefined,
      clientContactName:   v.clientContactName  || undefined,
      clientEmail:         v.clientEmail        || undefined,
      projectType:         v.projectType        || undefined,
      industry:            v.industry           || undefined,
      budgetRange:         v.budgetRange        || undefined,
      timelineExpectation: v.timelineExpectation || undefined,
      keyDeliverables:     v.keyDeliverables    || undefined,
      techPreferences:     v.techPreferences    || undefined,
      projectDescription:  v.projectDescription || undefined,
      additionalNotes:     v.additionalNotes    || undefined,
      industryVertical:    v.industryVertical   || undefined,
      serviceLine:         v.serviceLine        || undefined,
      geography:           v.geography          || undefined
    };

    const obs$ = this.draftId()
      ? this.proposalSvc.updateDraft(this.draftId()!, payload)
      : this.proposalSvc.create(payload);

    obs$.subscribe({
      next: proposal => {
        this.draftId.set(proposal.id);
        if (this.pendingFiles.length > 0) {
          this.uploadDocuments(proposal.id, isDraft);
        } else {
          this.onSaved(isDraft);
        }
      },
      error: err => {
        const msgs = err.error?.errors ?? [err.error?.message ?? 'Save failed.'];
        this.error.set(Array.isArray(msgs) ? msgs.join(' ') : msgs);
        this.loading.set(false);
        this.saving.set(false);
      }
    });
  }

  private uploadDocuments(proposalId: number, isDraft: boolean): void {
    this.uploadingDocs.set(true);
    const uploads = this.pendingFiles.map(f => this.proposalSvc.uploadDocument(proposalId, f));
    let completed = 0;

    uploads.forEach(obs => {
      obs.subscribe({
        next: () => {
          if (++completed === uploads.length) {
            this.pendingFiles = [];
            this.uploadingDocs.set(false);
            if (this.draftId()) {
              this.proposalSvc.getDocuments(this.draftId()!).subscribe({
                next: docs => this.savedDocuments.set(docs)
              });
            }
            this.onSaved(isDraft);
          }
        },
        error: () => {
          if (++completed === uploads.length) {
            this.uploadingDocs.set(false);
            this.onSaved(isDraft);
          }
        }
      });
    });
  }

  private onSaved(isDraft: boolean): void {
    this.loading.set(false);
    this.saving.set(false);
    if (isDraft) {
      this.success.set('Draft saved. You can continue editing or return later.');
      this.resumingDraft.set(true);
      return;
    }
    this.success.set('Proposal submitted for review!');
    setTimeout(() => this.router.navigate(['/sales/proposals']), 1500);
  }
}
