import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { AdminService } from '../../../services/admin.service';
import { User, Nutritionniste, Article, Commentaire, StatCard, Role, DashboardStats } from '../../../models/admin.model';

// Import your form components - adjust paths based on your actual structure
import { UserFormComponent } from '../client-form-admin/client-form-admin.component';
import { NutritionnisteFormComponent } from '../nutritionniste-form-admin/nutritionniste-form-admin.component';
import { ArticleFormComponent } from '../article-form-admin/article-form-admin.component';

type TabType = 'stats' | 'users' | 'nutritionnistes' | 'articles' | 'commentaires' |
               'create-user' | 'edit-user' | 'create-nutritionniste' | 'edit-nutritionniste' |
               'create-article' | 'edit-article';

type UserDisplay = User & { prenom?: string; nom?: string; actif?: boolean; specialite?: string; telephone?: string; nombreArticles?: number; };
type ArticleDisplay = Article & { auteurPrenom?: string; auteurNom?: string; };
type CommentaireDisplay = Commentaire & { utilisateurNom?: string; };

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    UserFormComponent,
    NutritionnisteFormComponent,
    ArticleFormComponent
  ],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {
  
  private adminService = inject(AdminService);
  Math = Math;

  // ===== SIGNALS =====
  activeTab = signal<TabType>('stats');
  searchTerm = signal('');
  sidebarOpen = signal(true);
  showNotification = signal<{ type: 'success' | 'error'; message: string } | null>(null);
  editingItem = signal<any>(null);

  // Mock data for demonstration - replace with actual API calls
  private _articles = signal<ArticleDisplay[]>([]);
  private _commentaires = signal<CommentaireDisplay[]>([]);

  // ===== COMPUTED PROPERTIES =====
  users = computed(() => this.adminService.users() as UserDisplay[]);
  loading = computed(() => this.adminService.loading());
  error = computed(() => this.adminService.error());

  filteredUsers = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const users = this.users();
    if (!term) return users;
    return users.filter(user =>
      (user.email || '').toLowerCase().includes(term) ||
      (user.prenom || '').toLowerCase().includes(term) ||
      (user.nom || '').toLowerCase().includes(term) ||
      (user.role || '').toLowerCase().includes(term)
    );
  });

  nutritionnistes = computed(() => this.adminService.nutritionnistes() as UserDisplay[]);
  filteredNutris = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const nutris = this.nutritionnistes();
    if (!term) return nutris;
    return nutris.filter(nutri =>
      (nutri.email || '').toLowerCase().includes(term) ||
      (nutri.prenom || '').toLowerCase().includes(term) ||
      (nutri.nom || '').toLowerCase().includes(term) ||
      (nutri.specialite || '').toLowerCase().includes(term)
    );
  });

  articles = computed(() => this._articles());
  filteredArticles = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const articles = this._articles();
    if (!term) return articles;
    return articles.filter(article =>
      (article.titre || '').toLowerCase().includes(term) ||
      (article.description || '').toLowerCase().includes(term) ||
      (article.auteurEmail || '').toLowerCase().includes(term) ||
      (article.auteurPrenom || '').toLowerCase().includes(term) ||
      (article.auteurNom || '').toLowerCase().includes(term)
    );
  });

  commentaires = computed(() => this._commentaires());

  statsCards = computed<StatCard[]>(() => [
    {
      title: 'Total Users',
      value: this.getStats().totalUsers,
      icon: '👥',
      color: '#CCB1F6',
      subtitle: 'All accounts'
    },
    {
      title: 'Nutritionists',
      value: this.getStats().totalNutritionistes,
      icon: '🥗',
      color: '#CDE26D',
      subtitle: 'Professional nutritionists'
    },
    {
      title: 'Articles',
      value: this.getStats().totalArticles,
      icon: '📄',
      color: '#F47552',
      subtitle: 'Published content'
    },
    {
      title: 'Comments',
      value: this.getStats().totalCommentaires,
      icon: '💬',
      color: '#9C27B0',
      subtitle: 'User engagement'
    }
  ]);

  constructor() {
    effect(() => {
      const n = this.showNotification();
      if (n) setTimeout(() => this.showNotification.set(null), 3000);
    });
  }

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.adminService.loadAllUsers().subscribe({
      next: () => {},
      error: (error) => console.error('Error loading users:', error)
    });
  }

  // ===== TAB MANAGEMENT =====
  setTab(tab: TabType): void {
    this.activeTab.set(tab);
    this.searchTerm.set('');
    this.editingItem.set(null);
  }

  toggleSidebar(): void {
    this.sidebarOpen.update(v => !v);
  }

  // ===== NAVIGATION METHODS =====
  navigateToCreate(type: 'user' | 'nutritionniste' | 'article'): void {
    switch (type) {
      case 'user':
        this.activeTab.set('create-user');
        break;
      case 'nutritionniste':
        this.activeTab.set('create-nutritionniste');
        break;
      case 'article':
        this.activeTab.set('create-article');
        break;
    }
    this.editingItem.set(null);
  }

  navigateToEdit(type: 'user' | 'nutritionniste' | 'article', id: number): void {
    let item: any = null;
    
    switch (type) {
      case 'user':
        item = this.adminService.getUserByIdLocal(id);
        if (item) {
          this.editingItem.set(item);
          this.activeTab.set('edit-user');
        }
        break;
      case 'nutritionniste':
        item = this.adminService.getNutritionnisteByIdLocal(id);
        if (item) {
          this.editingItem.set(item);
          this.activeTab.set('edit-nutritionniste');
        }
        break;
      case 'article':
        item = this._articles().find(a => a.id === id);
        if (item) {
          this.editingItem.set(item);
          this.activeTab.set('edit-article');
        }
        break;
    }
  }

  // ===== DELETE METHODS =====
  deleteItem(type: 'user' | 'nutritionniste' | 'article', item: any): void {
    if (!confirm(`Are you sure you want to delete this ${type}?`)) return;

    if (!item.id) return;

    // For users and nutritionists, use the service
    if (type === 'user' || type === 'nutritionniste') {
      this.adminService.deleteUser(item.id).subscribe({
        next: () => {
          this.showNotification.set({
            type: 'success',
            message: `${type.charAt(0).toUpperCase() + type.slice(1)} deleted successfully`
          });
        },
        error: () => {
          this.showNotification.set({
            type: 'error',
            message: `Error deleting ${type}`
          });
        }
      });
    } else {
      // For articles, handle locally (mock)
      this._articles.update(articles => articles.filter(a => a.id !== item.id));
      this.showNotification.set({
        type: 'success',
        message: 'Article deleted successfully'
      });
    }
  }

  deleteCommentaire(commentId: number): void {
    if (!confirm('Are you sure you want to delete this comment?')) return;

    this._commentaires.update(comments => comments.filter(c => c.id !== commentId));
    this.showNotification.set({
      type: 'success',
      message: 'Comment deleted successfully'
    });
  }

  // ===== FORM HANDLING =====
  onFormSubmit(type: 'user' | 'nutritionniste' | 'article'): void {
    this.showNotification.set({
      type: 'success',
      message: `${type.charAt(0).toUpperCase() + type.slice(1)} saved successfully`
    });

    setTimeout(() => {
      switch (type) {
        case 'user':
          this.activeTab.set('users');
          break;
        case 'nutritionniste':
          this.activeTab.set('nutritionnistes');
          break;
        case 'article':
          this.activeTab.set('articles');
          break;
      }
    }, 1500);
  }

  onFormCancel(type: 'user' | 'nutritionniste' | 'article'): void {
    switch (type) {
      case 'user':
        this.activeTab.set('users');
        break;
      case 'nutritionniste':
        this.activeTab.set('nutritionnistes');
        break;
      case 'article':
        this.activeTab.set('articles');
        break;
    }
  }

  // ===== UTILITY METHODS =====
  getStats(): DashboardStats {
    const users = this.adminService.users();
    return {
      totalUsers: users.length,
      totalNutritionistes: users.filter(u => u.role === Role.NUTRITIONNISTE).length,
      totalArticles: this._articles().length,
      totalClients: users.filter(u => u.role === Role.CLIENT).length,
      totalCommentaires: this._commentaires().length,
      newUsersThisMonth: 0,
      articlesThisMonth: 0
    };
  }

  getCommentaires(): CommentaireDisplay[] {
    return this._commentaires();
  }

  getArticleTitle(articleId: number): string {
    const article = this._articles().find(a => a.id === articleId);
    return article ? article.titre : 'Unknown Article';
  }

  formatDate(date?: Date): string {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-US');
  }
}
