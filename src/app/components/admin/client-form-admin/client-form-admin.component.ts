import { Component, Input, Output, EventEmitter, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminService } from '../../../services/admin.service';
import { User, Role } from '../../../models/admin.model';

type ExtendedUser = User & {
  prenom?: string;
  nom?: string;
  actif?: boolean;
};

@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './client-form-admin.component.html',
  styleUrls: ['./client-form-admin.component.css']
})
export class UserFormComponent implements OnInit {
  private adminService = inject(AdminService);

  @Input() user: User | null = null;
  @Input() isEditMode = false;
  @Output() submit = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  isSubmitting = signal(false);
  pageTitle = signal('Créer un utilisateur');
  showNotification = signal<{ type: 'success' | 'error'; message: string } | null>(null);

  userData = signal<ExtendedUser>({
    id: undefined,
    prenom: '',
    nom: '',
    email: '',
    role: Role.CLIENT,
    actif: true
  });

  isFormValid = computed(() => {
    const u = this.userData();
    return (u.prenom?.trim().length || 0) > 0 &&
           (u.nom?.trim().length || 0) > 0 &&
           (u.email?.trim().length || 0) > 0 &&
           this.isValidEmail(u.email);
  });

  constructor() {
    effect(() => {
      const n = this.showNotification();
      if (n) setTimeout(() => this.showNotification.set(null), 3000);
    });
  }

  ngOnInit(): void {
    if (this.isEditMode && this.user) {
      this.pageTitle.set('Modifier un utilisateur');
      this.userData.set({ ...this.user } as ExtendedUser);
    }
  }

  updateField(field: keyof ExtendedUser, event: Event): void {
    const target = event.target as HTMLInputElement;
    let value: ExtendedUser[keyof ExtendedUser];
    if (field === 'actif') {
      value = target.checked as ExtendedUser[keyof ExtendedUser];
    } else if (field === 'role') {
      value = target.value as Role as ExtendedUser[keyof ExtendedUser];
    } else {
      value = target.value as ExtendedUser[keyof ExtendedUser];
    }
    this.userData.update(u => ({ ...u, [field]: value }));
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  getRoleLabel(role: Role): string {
    switch (role) {
      case Role.ADMIN: return 'Admin';
      case Role.NUTRITIONNISTE: return 'Nutritionist';
      default: return 'Client';
    }
  }

  onSubmit(): void {
    if (!this.isFormValid()) {
      this.showNotification.set({ type: 'error', message: 'Champs manquants ou invalides' });
      return;
    }

    this.isSubmitting.set(true);
    const minimalPayload: User = {
      id: this.userData().id,
      email: this.userData().email.trim(),
      role: this.userData().role
    };

    if (this.isEditMode && this.userData().id) {
      this.adminService.updateUser(this.userData().id!, minimalPayload)
        .subscribe({
          next: () => {
            this.showNotification.set({ type: 'success', message: 'Utilisateur mis à jour' });
            this.submit.emit();
          },
          error: () => {
            this.showNotification.set({ type: 'error', message: 'Erreur lors de la mise à jour' });
          }
        }).add(() => this.isSubmitting.set(false));
    } else {
      this.isSubmitting.set(false);
      this.showNotification.set({
        type: 'error',
        message: 'Création non supportée (POST /api/admin/users inexistant)'
      });
    }
  }

  onCancel(): void {
    this.cancel.emit();
  }
}
