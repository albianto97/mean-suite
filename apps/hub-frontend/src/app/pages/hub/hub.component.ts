import { Component, computed, inject } from '@angular/core';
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
  user = this.auth.user;
  isAdmin = this.auth.isAdmin;

  visibleProjects = computed(() => {
    const user = this.user();
    if (!user) return [];
    if (user.role === 'admin') return this.projects;
    return this.projects.filter((p) => user.allowedProjects.includes(p.key));
  });

  hasAnyProject = computed(() => this.visibleProjects().length > 0);
}