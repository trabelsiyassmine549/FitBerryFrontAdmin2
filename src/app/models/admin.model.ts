// src/app/models/admin.model.ts

export enum Role {
  CLIENT = 'CLIENT',
  NUTRITIONNISTE = 'NUTRITIONNISTE',
  ADMIN = 'ADMIN'
}

// Base User matching backend User entity
export interface User {
  id?: number;
  email: string;
  motDePasse?: string; // optional for frontend forms
  role: Role;
}

// Nutritionniste with optional extra fields
export interface Nutritionniste extends User {
  prenom?: string;
  nom?: string;
  specialite?: string;
  telephone?: string;
  nombreArticles?: number;
}

// Article entity
export interface Article {
  id?: number;
  titre: string;
  description: string;
  imageURL?: string;
  auteurId?: number;
  auteurEmail?: string; // backend doesn't have prenom/nom for articles
  dateCreation?: Date;
}

// Commentaire entity
export interface Commentaire {
  id?: number;
  articleId: number;
  utilisateurId: number;
  contenu: string;
  dateCreation?: Date;
}

// Dashboard stats
export interface DashboardStats {
  totalUsers: number;
  totalNutritionistes: number;
  totalArticles: number;
  totalClients: number;
  totalCommentaires: number;
  newUsersThisMonth: number;
  articlesThisMonth: number;
}

// Optional: for stat cards
export interface StatCard {
  title: string;
  value: number;
  icon: string;
  color: string;
  subtitle: string;
}
