import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProposalService } from '../../../core/services/proposal.service';
import { ProposalResponse } from '../../../core/models/proposal.model';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-proposals',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './proposals.component.html',
  styleUrls: ['./proposals.component.scss']
})
export class ProposalsComponent implements OnInit {
  proposals = signal<ProposalResponse[]>([]);
  loading   = signal(true);
  error     = signal('');
  filter    = signal<string>('all');

  get isAdmin()     { return this.auth.currentUser()?.role === 'Admin'; }
  get isSalesRep()  { return this.auth.currentUser()?.role === 'SalesRepresentative'; }

  get filtered() {
    const f = this.filter();
    return f === 'all' ? this.proposals() : this.proposals().filter(p => p.status === f);
  }

  constructor(public auth: AuthService, private proposalSvc: ProposalService) {}

  ngOnInit(): void {
    const obs$ = this.isAdmin
      ? this.proposalSvc.getAllProposals()
      : this.proposalSvc.getMyProposals();

    obs$.subscribe({
      next: list => { this.proposals.set(list); this.loading.set(false); },
      error: ()   => { this.error.set('Failed to load proposals.'); this.loading.set(false); }
    });
  }

  setFilter(f: string) { this.filter.set(f); }

  countByStatus(status: string) {
    return this.proposals().filter(p => p.status === status).length;
  }
}
