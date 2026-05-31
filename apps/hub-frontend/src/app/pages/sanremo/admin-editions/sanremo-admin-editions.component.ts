import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SanremoAdvancedApiService } from '../../../core/sanremo/sanremo-advanced-api.service';
import { SanremoEdition } from '../../../core/sanremo/sanremo-advanced.models';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sanremo-admin-editions.component.html',
  styleUrls: ['./sanremo-admin-editions.component.css'],
})
export class SanremoAdminEditionsComponent implements OnInit {
  private api = inject(SanremoAdvancedApiService);
  editions: SanremoEdition[] = [];
  form: Partial<SanremoEdition> = { year: new Date().getFullYear(), name: `Sanremo ${new Date().getFullYear()}`, status: 'draft' };

  ngOnInit() { this.load(); }
  load() { this.api.listEditions().subscribe(r => this.editions = r.editions); }
  create() { this.api.createEdition(this.form).subscribe(() => { this.form = { status: 'draft' }; this.load(); }); }
  setStatus(e: SanremoEdition, status: SanremoEdition['status']) { this.api.updateEdition(e._id, { status }).subscribe(() => this.load()); }
}
