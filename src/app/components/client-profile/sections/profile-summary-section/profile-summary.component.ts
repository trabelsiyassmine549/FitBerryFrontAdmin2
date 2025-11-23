import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, OnInit } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ClientService } from '../../../../services/client.service';
import { FooterComponent } from '../../../../layout/footer/footer.component';

@Component({
  selector: 'app-profile-summary',
  standalone: true,
  imports: [CommonModule, FooterComponent],
  templateUrl: './profile-summary.component.html',
  styleUrls: ['./profile-summary.component.css']
})
export class ProfileSummaryComponent implements OnChanges, OnInit {
  @Input() profileForm!: FormGroup;
  @Input() imc: number | null = null;
  @Input() imcCategory: string = '';
  @Input() imcCategoryClass: string = '';
  @Output() editProfile = new EventEmitter<void>();

  // Propriétés calculées
  calories: number = 0;
  proteins: number = 0;
  carbs: number = 0;
  fats: number = 0;
  macroData: any[] = [];

  // Propriétés utilisateur
  userEmail: string = 'Chargement...';
  userInitials: string = 'U';
  isLoading: boolean = true;
  clientId: number = 11; // Remplacez par l'ID réel de l'utilisateur connecté
  showSuccessMessage: boolean = true;

  constructor(
    private router: Router,
    private clientService: ClientService
  ) {}

  ngOnInit(): void {
    this.loadUserData();

    // Hide success message after 5 seconds
    setTimeout(() => {
      this.showSuccessMessage = false;
    }, 5000);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['profileForm'] && this.profileForm) {
      this.calculateAll();
    }
  }

  // Charger les données utilisateur depuis le backend
  loadUserData(): void {
    this.isLoading = true;
    
    this.clientService.getClientProfile(this.clientId).subscribe({
      next: (clientProfile) => {
        // Supposons que le profil client contient un email
        // Si ce n'est pas le cas, vous devrez peut-être appeler un autre endpoint
        this.userEmail = clientProfile.email || 'utilisateur@exemple.com';
        this.userInitials = this.getUserInitials(this.userEmail);
        this.isLoading = false;
        console.log('Données utilisateur chargées:', clientProfile);
      },
      error: (error) => {
        console.error('Erreur lors du chargement du profil:', error);
        this.userEmail = 'Erreur de chargement';
        this.userInitials = 'E';
        this.isLoading = false;
        
        // Fallback: essayer de récupérer depuis le formulaire
        this.loadUserFromForm();
      }
    });
  }

  // Fallback: charger depuis le formulaire
  private loadUserFromForm(): void {
    if (this.profileForm) {
      const email = this.profileForm.get('email')?.value;
      if (email) {
        this.userEmail = email;
        this.userInitials = this.getUserInitials(email);
      } else {
        this.setDefaultUser();
      }
    } else {
      this.setDefaultUser();
    }
  }

  // Générer les initiales à partir de l'email
  private getUserInitials(email: string): string {
    if (!email || email === 'Chargement...' || email === 'Erreur de chargement') {
      return 'U';
    }
    
    try {
      // Extraire la partie avant @
      const username = email.split('@')[0];
      
      // Séparer par points, tirets, underscores
      const nameParts = username.split(/[._-]/);
      
      if (nameParts.length >= 2) {
        // Prendre la première lettre de chaque partie
        return (nameParts[0][0] + nameParts[1][0]).toUpperCase();
      } else if (username.length >= 2) {
        // Prendre les deux premières lettres
        return username.substring(0, 2).toUpperCase();
      } else {
        // Prendre la première lettre
        return username.charAt(0).toUpperCase();
      }
    } catch (error) {
      return 'U';
    }
  }

  // Valeur par défaut
  private setDefaultUser(): void {
    this.userEmail = 'Utilisateur';
    this.userInitials = 'U';
  }

  // Navigation
  navigateToArticles(): void {
    this.router.navigate(['/articles']);
  }

  logout(): void {
    // Nettoyer le stockage local si nécessaire
    localStorage.removeItem('currentUser');
    localStorage.removeItem('token');
    
    // Rediriger vers login
    this.router.navigate(['/login']);
  }

  // Calcul des besoins nutritionnels
  calculateAll(): void {
    this.calories = this.calculateCalories();
    this.proteins = Math.round(this.calories * 0.3 / 4);
    this.carbs = Math.round(this.calories * 0.5 / 4);
    this.fats = Math.round(this.calories * 0.2 / 9);
    
    this.macroData = [
      { 
        name: 'Protéines', 
        value: this.proteins, 
        color: '#FF6B4A',
        percentage: 30
      },
      { 
        name: 'Glucides', 
        value: this.carbs, 
        color: '#9B7EDE',
        percentage: 50
      },
      { 
        name: 'Lipides', 
        value: this.fats, 
        color: '#7FD15E',
        percentage: 20
      }
    ];
  }

  calculateCalories(): number {
    const poids = this.profileForm.get('poids')?.value;
    const taille = this.profileForm.get('taille')?.value;
    const age = this.profileForm.get('age')?.value;
    const sexe = this.profileForm.get('sexe')?.value;
    const niveauActivite = this.profileForm.get('niveauActivite')?.value;

    if (!poids || !taille || !age || !sexe) return 0;

    let bmr = 0;
    
    if (sexe === 'Homme') {
      bmr = 88.362 + (13.397 * poids) + (4.799 * taille) - (5.677 * age);
    } else {
      bmr = 447.593 + (9.247 * poids) + (3.098 * taille) - (4.330 * age);
    }

    let activityFactor = 1.2;
    switch(niveauActivite) {
      case 'Modéré':
        activityFactor = 1.375;
        break;
      case 'Actif':
        activityFactor = 1.55;
        break;
      case 'Très actif':
        activityFactor = 1.725;
        break;
    }

    return Math.round(bmr * activityFactor);
  }

  onEditProfile(): void {
    this.editProfile.emit();
  }
}