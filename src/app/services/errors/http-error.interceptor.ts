import {
  HttpContextToken,
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, TimeoutError, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { ErrorHandlingService } from './error-handling.service';

/**
 * Jeton de contexte HTTP permettant à un service de gérer lui-même un repli (fallback)
 * avant qu'une redirection automatique vers la page d'erreur ne soit déclenchée.
 */
export const SKIP_ERROR_REDIRECT = new HttpContextToken<boolean>(() => false);

/**
 * Intercepteur HTTP global chargé de capturer automatiquement :
 * - les erreurs HTTP (404, 500, 503, 429, 408, 0 / serveur injoignable, etc.) ;
 * - les réponses vides/nulles sur une recherche par identifiant (élément inexistant en BD) ;
 * - les réponses nulles sur une collection (BD ne remontant plus aucune donnée) ;
 * - les dépassements de délai (TimeoutError / surcharge BD).
 */
@Injectable()
export class HttpErrorInterceptor implements HttpInterceptor {
  constructor(private errorHandlingService: ErrorHandlingService) {}

  intercept(
    req: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {
    // Laisse passer sans redirection les ressources statiques ou les requêtes marquées SKIP_ERROR_REDIRECT
    if (
      this.errorHandlingService.estRessourceStatique(req.url) ||
      req.context.get(SKIP_ERROR_REDIRECT)
    ) {
      return next.handle(req);
    }

    return next.handle(req).pipe(
      tap((event) => {
        // Vérifie les réponses HTTP 200 vides/nulles sur les requêtes GET
        if (event instanceof HttpResponse && req.method.toUpperCase() === 'GET') {
          this.verifierReponseVide(req.url, event.body);
        }
      }),
      catchError((error: unknown) => {
        if (error instanceof TimeoutError) {
          this.errorHandlingService.handleDatabaseOverload(
            'Délai de réponse dépassé lors de la communication avec le serveur.',
            '408'
          );
        } else if (error instanceof HttpErrorResponse) {
          this.errorHandlingService.handleHttpError(error, req.url, req.method);
        }
        return throwError(() => error);
      })
    );
  }

  /**
   * Détecte les cas où le backend renvoie HTTP 200 avec un corps vide/null :
   * - sur une route avec identifiant (<ressource>/<id>) : l'élément n'existe pas en BD ;
   * - sur une collection : la base de données ne remonte plus aucune donnée exploitable.
   */
  private verifierReponseVide(url: string, body: unknown): void {
    // Ignore les endpoints de types/référentiels internes ou d'authentification
    if (/\/?(api\/type|api\/format|utilisateurs|groupes|menus?)/i.test(url)) {
      return;
    }

    const { ressource, id } = this.errorHandlingService.extraireRessourceEtId(url);

    // Recherche par ID ayant renvoyé null, undefined ou un objet vide {}
    if (id) {
      const estObjetVide =
        body !== null &&
        typeof body === 'object' &&
        !Array.isArray(body) &&
        Object.keys(body as Record<string, unknown>).length === 0;

      if (body === null || body === undefined || estObjetVide) {
        this.errorHandlingService.handleNotFoundEntity(ressource, id);
      }
      return;
    }

    // Requête de collection ayant renvoyé null ou undefined (absence totale de réponse BD)
    if (body === null || body === undefined) {
      this.errorHandlingService.handleEmptyDatabase(ressource);
    }
  }
}
