import { Component, Input, Output, EventEmitter, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminService } from '../../../services/admin.service';
import { Article, Nutritionniste } from '../../../models/admin.model';

type ArticleFormData = Article & { auteurPrenom?: string; auteurNom?: string };

@Component({
  selector: 'app-article-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './article-form-admin.component.html',
  styleUrls: ['./article-form-admin.component.css']
})
export class ArticleFormComponent implements OnInit {
  private adminService = inject(AdminService);

  @Input() article: Article | null = null;
  @Input() isEditMode = false;
  @Output() submit = new EventEmitter<ArticleFormData>();
  @Output() cancel = new EventEmitter<void>();

  isSubmitting = signal(false);
  pageTitle = signal('Créer un article');
  showNotification = signal<{ type: 'success' | 'error'; message: string } | null>(null);

  articleData = signal<ArticleFormData>({
    id: undefined,
    titre: '',
    description: '',
    imageURL: '',
    auteurId: undefined,
    auteurEmail: '',
    auteurPrenom: '',
    auteurNom: ''
  });

  // computed
  nutritionnistes = computed(() => this.adminService.nutritionnistes() as Nutritionniste[]);
  descriptionLength = computed(() => this.articleData().description?.length || 0);
  isFormValid = computed(() => {
    const a = this.articleData();
    return a.titre?.trim().length > 0 &&
           a.description?.trim().length > 0;
  });

  constructor() {
    effect(() => {
      const n = this.showNotification();
      if (n) setTimeout(() => this.showNotification.set(null), 3000);
    });
  }

  ngOnInit(): void {
    if (this.isEditMode && this.article) {
      this.pageTitle.set('Modifier l\'article');
      this.articleData.set({ ...this.article } as ArticleFormData);
    }
  }

  updateField(field: keyof ArticleFormData, event: Event): void {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement;
    this.articleData.update(a => ({ ...a, [field]: target.value } as ArticleFormData));
  }

  selectAuteur(event: Event): void {
    const target = event.target as HTMLInputElement | HTMLSelectElement;
    const id = Number(target.value);
    const nutri = this.adminService.getNutritionnisteByIdLocal(id) as Nutritionniste | undefined;
    this.articleData.update(a => ({
      ...a,
      auteurId: nutri?.id,
      auteurEmail: nutri?.email,
      auteurPrenom: (nutri as any)?.prenom || '',
      auteurNom: (nutri as any)?.nom || ''
    }));
  }

  removeImage(): void {
    this.articleData.update(a => ({ ...a, imageURL: '' }));
  }

  onImageError(): void {
    this.articleData.update(a => ({ ...a, imageURL: '' }));
  }

  saveDraft(): void {
    const draft = this.articleData();
    localStorage.setItem('article-draft', JSON.stringify(draft));
    this.showNotification.set({ type: 'success', message: 'Brouillon enregistré' });
  }

  isDescriptionWarning(): boolean {
    return this.descriptionLength() > 900;
  }

  onSubmit(): void {
    if (!this.isFormValid()) {
      this.showNotification.set({ type: 'error', message: 'Remplissez tous les champs obligatoires' });
      return;
    }
    if (!this.articleData().auteurId) {
      this.showNotification.set({ type: 'error', message: 'Sélectionnez un auteur (nutritionniste)' });
      return;
    }

    this.isSubmitting.set(true);
    const payload = {
      titre: this.articleData().titre.trim(),
      description: this.articleData().description.trim(),
      imageURL: this.articleData().imageURL || null
    };

    const nutritionnisteId = this.articleData().auteurId!;
    const obs = this.isEditMode && this.articleData().id
      ? this.adminService.updateArticleForNutritionniste(this.articleData().id!, nutritionnisteId, payload)
      : this.adminService.createArticleForNutritionniste(nutritionnisteId, payload);

    obs.subscribe({
      next: () => {
        this.showNotification.set({
          type: 'success',
          message: this.isEditMode ? 'Article mis à jour' : 'Article créé'
        });
        const result: ArticleFormData = {
          ...this.articleData(),
          titre: payload.titre,
            description: payload.description,
            imageURL: (payload.imageURL === null ? undefined : payload.imageURL),
        };
        this.submit.emit(result);
      },
      error: () => {
        this.showNotification.set({
          type: 'error',
          message: this.isEditMode ? 'Erreur mise à jour article' : 'Erreur création article'
        });
      }
    }).add(() => this.isSubmitting.set(false));
  }

  onCancel(): void {
    this.cancel.emit();
  }
}
