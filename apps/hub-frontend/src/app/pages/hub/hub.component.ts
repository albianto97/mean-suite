import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import {PROJECTS} from "../../core/projects/project.config";

@Component({
  selector: 'app-hub',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './hub.component.html',
  styleUrls: ['./hub.component.css'],
})
export class HubComponent {
  private auth = inject(AuthService);

  projects = PROJECTS;

  can(projectKey: string): boolean {
    const u = this.auth.getUser();
    if (!u) return false;
    if (u.role === 'admin') return true;
    return (u.allowedProjects || []).includes(projectKey);
  }

  get isAdmin(): boolean {
    return this.auth.getUser()?.role === 'admin';
  }

  get hasAnyProject(): boolean {
    return this.projects.some((p) => this.can(p.key));
  }
}