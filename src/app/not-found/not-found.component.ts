import { Location } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { combineLatest, Subscription } from 'rxjs';
import {
  CATALOGUE_ERREURS,
  ErrorHandlingService,
  IErrorDetails,
} from '../services/errors/error-handling.service';

export { IErrorDetails };

/**
 * Page centralisée de gestion des erreurs :
 * - Erreurs de routage / HTTP (400, 401, 403, 404, 408, 409, 422, 429, 500, 502, 503, 504, 0/réseau)
 * - Erreurs liées aux données (ID inexistant en BD, BD vide, BD surchargée)
 * - Erreurs empêchant l'affichage correct d'un formulaire
 */
@Component({
  selector: 'app-not-found',
  templateUrl: './not-found.component.html',
  styleUrls: ['./not-found.component.sass']
})
export class NotFoundComponent implements OnInit, OnDestroy {
  errorInfo: IErrorDetails = CATALOGUE_ERREURS['404'];
  private subscription?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private location: Location,
    private errorHandlingService: ErrorHandlingService
  ) {}

  ngOnInit(): void {
    this.subscription = combineLatest([
      this.route.paramMap,
      this.route.queryParamMap,
      this.route.data,
    ]).subscribe(([params, queryParams, data]) => {
      const state = (history.state || {}) as Partial<IErrorDetails & { message?: string }>;
      const storedError = this.errorHandlingService.getLastError();

      const paramCode = params.get('code');
      const queryCode = queryParams.get('code');

      // Réutilise le contexte enregistré par ErrorHandlingService s'il correspond à la route d'erreur
      const useStoredContext =
        !!storedError &&
        (!!paramCode || !!queryCode || state.code !== undefined) &&
        (!paramCode ||
          paramCode.toUpperCase() === storedError.code.toUpperCase() ||
          this.errorHandlingService.resolveError(paramCode).code === storedError.code);

      const rawCode =
        paramCode ??
        queryCode ??
        (data['code'] !== undefined ? String(data['code']) : undefined) ??
        (state.code !== undefined ? String(state.code) : undefined) ??
        (useStoredContext ? storedError?.code : undefined) ??
        '404';

      const baseError = this.errorHandlingService.resolveError(rawCode);
      const contextSource: Partial<IErrorDetails & { message?: string }> = {
        ...(useStoredContext && storedError ? storedError : {}),
        ...state,
      };

      const customTitre = queryParams.get('titre') ?? contextSource.titre;
      const customSignification =
        queryParams.get('signification') ??
        queryParams.get('message') ??
        contextSource.signification ??
        contextSource.message;
      const customDetail = queryParams.get('detail') ?? contextSource.detail;
      const hasCustomSuggestion =
        queryParams.has('suggestion') || contextSource.suggestion !== undefined;
      const customSuggestion = queryParams.has('suggestion')
        ? queryParams.get('suggestion') || undefined
        : contextSource.suggestion || undefined;

      this.errorInfo = {
        ...baseError,
        titre: customTitre || baseError.titre,
        signification: customSignification || baseError.signification,
        detail: customDetail || undefined,
        suggestion: hasCustomSuggestion ? customSuggestion : baseError.suggestion,
        icon: contextSource.icon || baseError.icon,
        severity: contextSource.severity || baseError.severity,
        canRetry:
          contextSource.canRetry !== undefined
            ? contextSource.canRetry
            : baseError.canRetry,
        sourceUrl: contextSource.sourceUrl,
      };
    });
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  /** Revient à la page précédente dans l'historique du navigateur */
  retour(): void {
    this.errorHandlingService.clearLastError();
    this.location.back();
  }

  /**
   * Redirige vers la page d'accueil si l'utilisateur est connecté,
   * sinon vers la page de connexion.
   */
  allerAccueil(): void {
    this.errorHandlingService.clearLastError();
    this.router.navigate([this.estConnecte() ? '/parcours/accueil' : '/login']);
  }

  /** Redirige vers la page de connexion (cas 401) */
  allerConnexion(): void {
    this.errorHandlingService.clearLastError();
    this.router.navigate(['/login']);
  }

  /**
   * Relance la page d'origine sur laquelle l'erreur est survenue,
   * ou recharge la page courante si aucune URL d'origine n'est connue.
   */
  reessayer(): void {
    const cible = this.errorInfo.sourceUrl;
    this.errorHandlingService.clearLastError();
    if (cible && !cible.includes('/erreur')) {
      this.router.navigateByUrl(cible);
    } else {
      window.location.reload();
    }
  }

  private estConnecte(): boolean {
    try {
      return !!localStorage.getItem('currentUser');
    } catch {
      return false;
    }
  }
}
