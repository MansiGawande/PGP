import { Component, OnInit, inject, signal, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule, FormBuilder, FormArray, FormGroup,
  Validators, AbstractControl
} from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { WorkflowService } from '../../../core/services/workflow.service';
import {
  APPROVER_ROLES, APPROVER_ROLE_ORDER, ApproverCandidate, ApproverRole
} from '../../../core/models/workflow.model';

@Component({
  selector: 'app-create-workflow',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './create-workflow.component.html',
  styleUrls: ['./create-workflow.component.scss']
})
export class CreateWorkflowComponent implements OnInit {
  private readonly fb      = inject(FormBuilder);
  private readonly svc     = inject(WorkflowService);
  private readonly router  = inject(Router);
  private readonly route   = inject(ActivatedRoute);
  private readonly el      = inject(ElementRef<HTMLElement>);

  approvers         = signal<ApproverCandidate[]>([]);
  approversLoading  = signal(true);
  openPickerIndex   = signal<number | null>(null);

  loading   = signal(false);
  saving    = signal(false);
  error     = signal('');
  success   = signal('');
  editId    = signal<string | null>(null);

  form = this.fb.group({
    name:        ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', [Validators.maxLength(2000)]],
    isActive:    [true],
    stages:      this.fb.array<FormGroup>([])
  });

  get stages(): FormArray<FormGroup> {
    return this.form.get('stages') as FormArray<FormGroup>;
  }

  get isEditMode() { return !!this.editId(); }

  ngOnInit(): void {
    this.loadApprovers();

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.editId.set(id);
      this.loading.set(true);
      this.svc.getById(id).subscribe({
        next: w => {
          this.form.patchValue({
            name:        w.name,
            description: w.description,
            isActive:    w.isActive
          });
          w.stages?.forEach(s => this.addStage({
            name:           s.name,
            description:    s.description,
            approverRole:   s.approverRole as ApproverRole,
            approverUserId: s.approverUserId
          }));
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Failed to load workflow.');
          this.loading.set(false);
        }
      });
    } else {
      this.addStage();
    }
  }

  loadApprovers(): void {
    this.approversLoading.set(true);
    this.loadApproversFromApi();
  }

  private loadApproversFromApi(): void {
    this.svc.getApprovers().subscribe({
      next: list => {
        const normalized = (list ?? [])
          .map(c => this.normalizeCandidate(c))
          .filter((c): c is ApproverCandidate => c !== null);
        this.approvers.set(this.sortApprovers(normalized));
        this.approversLoading.set(false);
      },
      error: () => {
        this.approvers.set([]);
        this.approversLoading.set(false);
      }
    });
  }

  private normalizeCandidate(raw: ApproverCandidate): ApproverCandidate | null {
    const userId   = raw.userId;
    const fullName = raw.fullName;
    const email    = raw.email ?? '';
    const role     = raw.role;

    if (!userId || !fullName) return null;
    if (role !== 'Admin' && role !== 'Financer' && role !== 'DeliveryManager') return null;

    return { userId, fullName, email, role };
  }

  private sortApprovers(list: ApproverCandidate[]): ApproverCandidate[] {
    return [...list].sort((a, b) => {
      const roleOrder = APPROVER_ROLE_ORDER[a.role] - APPROVER_ROLE_ORDER[b.role];
      return roleOrder !== 0 ? roleOrder : a.fullName.localeCompare(b.fullName);
    });
  }

  createStageGroup(data?: {
    name?: string;
    description?: string;
    approverRole?: ApproverRole;
    approverUserId?: string;
  }): FormGroup {
    return this.fb.group({
      name:           [data?.name ?? '', [Validators.required, Validators.maxLength(200)]],
      description:    [data?.description ?? '', [Validators.required, Validators.maxLength(1000)]],
      approverRole:   [data?.approverRole ?? 'Financer', Validators.required],
      approverUserId: [data?.approverUserId ?? '', Validators.required]
    });
  }

  addStage(data?: Parameters<typeof this.createStageGroup>[0]): void {
    this.stages.push(this.createStageGroup(data));
  }

  removeStage(index: number): void {
    if (this.stages.length <= 1) return;
    this.stages.removeAt(index);
  }

  adminApprovers(): ApproverCandidate[] {
    return this.approvers().filter(a => a.role === 'Admin');
  }

  financerApprovers(): ApproverCandidate[] {
    return this.approvers().filter(a => a.role === 'Financer');
  }

  deliveryApprovers(): ApproverCandidate[] {
    return this.approvers().filter(a => a.role === 'DeliveryManager');
  }

  roleLabel(role: ApproverRole): string {
    return APPROVER_ROLES.find(r => r.value === role)?.label ?? role;
  }

  roleBadgeClass(role: ApproverRole): string {
    if (role === 'Admin')           return 'badge badge--admin';
    if (role === 'Financer')        return 'badge badge--financer';
    return 'badge badge--delivery';
  }

  selectedApprover(stage: AbstractControl): ApproverCandidate | null {
    const userId = stage.get('approverUserId')?.value as string;
    if (!userId) return null;
    return this.approvers().find(c => c.userId === userId) ?? null;
  }

  togglePicker(index: number): void {
    if (this.approversLoading()) return;
    this.openPickerIndex.update(cur => (cur === index ? null : index));
  }

  selectApprover(index: number, candidate: ApproverCandidate): void {
    const grp = this.stages.at(index);
    grp.patchValue({
      approverUserId: candidate.userId,
      approverRole:   candidate.role
    });
    grp.get('approverUserId')?.markAsTouched();
    this.openPickerIndex.set(null);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.el.nativeElement.contains(event.target as Node)) {
      this.openPickerIndex.set(null);
    }
  }

  stageLabel(index: number): string {
    return `Stage ${index + 1}`;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.success.set('');

    const v = this.form.getRawValue();
    const payload = {
      name:        v.name!,
      description: v.description ?? '',
      isActive:    v.isActive ?? true,
      stages: (v.stages ?? []).map((s, i) => ({
        name:           s['name']!,
        description:    s['description']!,
        approverRole:   s['approverRole']!,
        approverUserId: [s['approverUserId']!] as string[],  // backend expects List<string>
        orderIndex:     i + 1                                // backend requires [Range(1,100)]
      }))
    };

    const id = this.editId();
    const req$ = id
      ? this.svc.update(id, payload)
      : this.svc.create(payload);

    req$.subscribe({
      next: () => {
        this.success.set(id ? 'Workflow updated.' : 'Workflow created successfully.');
        this.saving.set(false);
        setTimeout(() => this.router.navigate(['/admin/workflows']), 1200);
      },
      error: (e) => {
        this.error.set(e.error?.message ?? 'Save failed.');
        this.saving.set(false);
      }
    });
  }
}
