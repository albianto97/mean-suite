import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type AccessRequestStatus = 'pending' | 'approved' | 'rejected';

export type AccessRequest = {
  _id: string;
  user: string;
  email: string;
  projectKey: string;
  status: AccessRequestStatus;
  message?: string;
  reviewedBy?: string | null;
  retryAt?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

@Injectable({ providedIn: 'root' })
export class AccessRequestsService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/api/access-requests`;

  mine() {
    return this.http.get<{ requests: AccessRequest[] }>(`${this.base}/mine`);
  }

  create(projectKey: string, message = '') {
    return this.http.post<{ request: AccessRequest; alreadyPending?: boolean }>(this.base, {
      projectKey,
      message,
    });
  }

  list() {
    return this.http.get<{ requests: AccessRequest[] }>(this.base);
  }

  review(id: string, status: 'approved' | 'rejected', adminPassword: string) {
    return this.http.patch<{ request: AccessRequest; user?: any }>(`${this.base}/${id}/review`, {
      status, adminPassword,
    });
  }
}
