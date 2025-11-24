import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, throwError, map } from 'rxjs';
import { User, Nutritionniste, Article, Role, DashboardStats } from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private apiUrl = '/api/admin';

  // Signals for state management
  private _users = signal<User[]>([]);
  private _loading = signal<boolean>(false);
  private _error = signal<string | null>(null);

  constructor(private http: HttpClient) {}

  // ===== COMPUTED SIGNALS =====
  users = computed(() => this._users());
  loading = computed(() => this._loading());
  error = computed(() => this._error());

  nutritionnistes = computed(() => this._users().filter(u => u.role === Role.NUTRITIONNISTE));
  clients = computed(() => this._users().filter(u => u.role === Role.CLIENT));
  admins = computed(() => this._users().filter(u => u.role === Role.ADMIN));

  // ===== HTTP METHODS =====
  loadAllUsers(): Observable<User[]> {
    this._loading.set(true);
    this._error.set(null);

    return this.http.get<User[]>(`${this.apiUrl}/users`).pipe(
      tap(users => {
        this._users.set(users);
        this._loading.set(false);
      }),
      catchError(error => {
        this._loading.set(false);
        this._error.set('Error loading users');
        return this.handleError(error);
      })
    );
  }

  getUserById(userId: number): Observable<User> {
    this._loading.set(true);
    return this.http.get<User>(`${this.apiUrl}/users/${userId}`).pipe(
      tap(() => this._loading.set(false)),
      catchError(error => {
        this._loading.set(false);
        this._error.set('Error loading user');
        return this.handleError(error);
      })
    );
  }

  createUser(user: User): Observable<User> {
    // Backend has no POST /api/admin/users -> surface controlled error
    return throwError(() => new Error('Création utilisateur non supportée (endpoint POST absent)'));
  }

  updateUser(userId: number, userDetails: User): Observable<User> {
    this._loading.set(true);
    return this.http.put<User>(`${this.apiUrl}/users/${userId}`, userDetails).pipe(
      tap(updatedUser => {
        this._users.update(users => users.map(u => u.id === userId ? updatedUser : u));
        this._loading.set(false);
      }),
      catchError(error => {
        this._loading.set(false);
        this._error.set('Error updating user');
        return this.handleError(error);
      })
    );
  }

  deleteUser(userId: number): Observable<void> {
    this._loading.set(true);
    return this.http.delete<void>(`${this.apiUrl}/users/${userId}`).pipe(
      tap(() => {
        this._users.update(users => users.filter(u => u.id !== userId));
        this._loading.set(false);
      }),
      catchError(error => {
        this._loading.set(false);
        this._error.set('Error deleting user');
        return this.handleError(error);
      })
    );
  }

  getUserByIdLocal(id: number): User | undefined {
    return this._users().find(u => u.id === id);
  }

  getNutritionnisteByIdLocal(id: number): Nutritionniste | undefined {
    return this._users().find(u => u.id === id && u.role === Role.NUTRITIONNISTE) as Nutritionniste;
  }

  clearError(): void {
    this._error.set(null);
  }

  // ===== ARTICLES (Nutritionniste context) =====
  getAllArticles(): Observable<Article[]> {
    return this.http.get<Article[]>('/api/articles').pipe(
      catchError(err => this.handleError(err))
    );
  }

  createArticleForNutritionniste(nutritionnisteId: number, data: { titre: string; description: string; imageURL?: string | null }): Observable<any> {
    return this.http.post<any>(`/api/articles/nutritionniste/${nutritionnisteId}`, {
      titre: data.titre,
      description: data.description,
      imageURL: data.imageURL || null
    }).pipe(catchError(err => this.handleError(err)));
  }

  updateArticleForNutritionniste(articleId: number, nutritionnisteId: number, data: { titre: string; description: string; imageURL?: string | null }): Observable<any> {
    return this.http.put<any>(`/api/articles/${articleId}/nutritionniste/${nutritionnisteId}`, {
      titre: data.titre,
      description: data.description,
      imageURL: data.imageURL || null
    }).pipe(catchError(err => this.handleError(err)));
  }

  deleteArticleForNutritionniste(articleId: number, nutritionnisteId: number): Observable<void> {
    return this.http.delete<void>(`/api/articles/${articleId}/nutritionniste/${nutritionnisteId}`)
      .pipe(catchError(err => this.handleError(err)));
  }

  // ===== ARTICLES (Admin endpoints) =====
  adminGetAllArticles(): Observable<Article[]> {
    return this.http.get<Article[]>('/api/articles/admin/all')
      .pipe(catchError(err => this.handleError(err)));
  }

  adminUpdateArticle(articleId: number, data: { titre: string; description: string; imageURL?: string | null }): Observable<any> {
    return this.http.put<any>(`/api/articles/admin/${articleId}`, {
      titre: data.titre,
      description: data.description,
      imageURL: data.imageURL || null
    }).pipe(catchError(err => this.handleError(err)));
  }

  adminDeleteArticle(articleId: number): Observable<void> {
    return this.http.delete<void>(`/api/articles/admin/${articleId}`)
      .pipe(catchError(err => this.handleError(err)));
  }

  // ===== COMMENTAIRES =====
  addCommentaire(articleId: number, payload: { titre: string; description: string; userId: number }): Observable<any> {
    return this.http.post<any>(`/api/articles/${articleId}/commentaires`, payload)
      .pipe(catchError(err => this.handleError(err)));
  }

  getCommentairesByArticle(articleId: number): Observable<any[]> {
    return this.http.get<any[]>(`/api/articles/${articleId}/commentaires`)
      .pipe(catchError(err => this.handleError(err)));
  }

  adminGetAllCommentaires(): Observable<any[]> {
    return this.http.get<any[]>('/api/articles/admin/commentaires')
      .pipe(catchError(err => this.handleError(err)));
  }

  adminDeleteCommentaire(commentaireId: number): Observable<void> {
    return this.http.delete<void>(`/api/articles/admin/commentaires/${commentaireId}`)
      .pipe(catchError(err => this.handleError(err)));
  }

  private handleError(error: any): Observable<never> {
    console.error('API Error:', error);
    let errorMessage = 'An error occurred';
    if (error.error instanceof ErrorEvent) {
      errorMessage = error.error.message;
    } else {
      errorMessage = `Error: ${error.status} - ${error.message}`;
    }
    return throwError(() => new Error(errorMessage));
  }
}
