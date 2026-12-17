import { HttpErrorResponse } from '@angular/common/http';
import { ErrorHandler, Injectable } from '@angular/core';
import { ErrorHandlingService } from './error-handling.service';

/**
 * Gestionnaire global des erreurs d'exécution Angular.
 * Intercepte notamment les erreurs de rendu ou de données incomplètes empêchant
 * l'affichage correct d'un formulaire ou d'un tableau (ex: colonne introuvable,
 * propriété indéfinie dans le template, contrôle de formulaire manquant) et
 * redirige proprement vers la page d'erreur (NotFoundComponent).
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  constructor(private errorHandlingService: ErrorHandlingService) {}

  handleError(error: any): void {
    // Conserve toujours la trace complète dans la console pour le diagnostic
    console.error('Erreur globale interceptée :', error);

    const realError = error?.rejection || error;

    // Les erreurs HTTP sont déjà prises en charge par HttpErrorInterceptor
    if (realError instanceof HttpErrorResponse) {
      return;
    }

    const rawMessage = String(realError?.message || realError || '').trim();

    // Ignore les avertissements bénins du navigateur ou du cycle de détection en mode dev
    if (
      !rawMessage ||
      rawMessage.includes('ExpressionChangedAfterItHasBeenCheckedError') ||
      rawMessage.includes('NG0100') ||
      rawMessage.includes('ResizeObserver loop')
    ) {
      return;
    }

    // Redirige vers la page d'erreur en précisant la cause résumée
    this.errorHandlingService.handleFormRenderError(
      undefined,
      this.formaterMessageTechnique(rawMessage)
    );
  }

  /**
   * Nettoie le message d'erreur technique pour n'afficher que la première ligne utile.
   */
  private formaterMessageTechnique(message: string): string {
    const premiereLigne = message.split('\n')[0].trim();
    return premiereLigne.replace(/^Error:\s*/i, '');
  }
}
