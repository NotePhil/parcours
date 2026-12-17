import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, Injector, NgZone } from '@angular/core';
import { Router } from '@angular/router';

/**
 * Structure décrivant une erreur affichée par la page de gestion des erreurs (NotFoundComponent).
 */
export interface IErrorDetails {
  /** Code court affiché dans le badge principal (ex: 404, BD-404, FORM, BD-VIDE, 503) */
  code: string;
  /** Titre affiché dans le bandeau vert de la carte */
  titre: string;
  /** Explication claire et concise de l'erreur */
  signification: string;
  /** Suggestion de résolution proposée à l'utilisateur (facultative) */
  suggestion?: string;
  /** Précision contextuelle courte (ex: ressource / identifiant / cause technique résumée) */
  detail?: string;
  /** Classe d'icône FontAwesome (sans le préfixe "fas") */
  icon: string;
  /** Niveau visuel de gravité déterminant la couleur du badge */
  severity: 'warning' | 'danger' | 'info';
  /** Affiche le bouton "Réessayer" lorsque l'opération peut être relancée */
  canRetry?: boolean;
  /** URL d'origine sur laquelle l'erreur est survenue (utilisée par le bouton Réessayer) */
  sourceUrl?: string;
}

/**
 * Catalogue centralisé des erreurs HTTP, des erreurs de données / base de données
 * et des erreurs d'affichage de formulaire.
 */
export const CATALOGUE_ERREURS: Record<string, IErrorDetails> = {
  // --- Erreurs liées aux données, aux formulaires et à la base de données ---
  DATA_NOT_FOUND: {
    code: 'BD-404',
    titre: 'Élément introuvable en base de données',
    signification:
      "L'identifiant de l'élément que vous essayez de modifier ou d'afficher n'existe pas dans votre base de données.",
    suggestion:
      "Vérifiez l'identifiant demandé ou retournez à la liste pour sélectionner un élément existant.",
    icon: 'fa-database',
    severity: 'warning',
    canRetry: false,
  },
  FORM_ERROR: {
    code: 'FORM',
    titre: 'Affichage du formulaire impossible',
    signification:
      "Un élément manquant ou incohérent empêche l'affichage correct de ce formulaire.",
    suggestion:
      "Revenez à la page précédente, vérifiez les données associées à cet élément ou contactez l'administrateur.",
    icon: 'fa-exclamation-triangle',
    severity: 'danger',
    canRetry: true,
  },
  DB_EMPTY: {
    code: 'BD-VIDE',
    titre: 'Aucune donnée disponible',
    signification:
      'La base de données ne remonte actuellement aucune donnée pour cette ressource.',
    suggestion:
      'Vérifiez que la base de données est bien active et alimentée, puis réessayez dans quelques instants.',
    icon: 'fa-inbox',
    severity: 'info',
    canRetry: true,
  },
  DB_OVERLOAD: {
    code: '503',
    titre: 'Base de données surchargée',
    signification:
      'La base de données ou le serveur est actuellement surchargé et ne peut pas répondre à votre demande.',
    suggestion:
      'Patientez quelques instants avant de réessayer. Si la surcharge persiste, contactez le support technique.',
    icon: 'fa-tachometer-alt',
    severity: 'danger',
    canRetry: true,
  },

  // --- Erreurs HTTP standard ---
  '400': {
    code: '400',
    titre: 'Requête invalide',
    signification: 'Les informations transmises ne peuvent pas être traitées par le serveur.',
    suggestion: 'Vérifiez les données saisies puis recommencez votre opération.',
    icon: 'fa-exclamation-circle',
    severity: 'info',
  },
  '401': {
    code: '401',
    titre: 'Authentification requise',
    signification:
      'Votre session a expiré ou vous devez être connecté pour accéder à cette page.',
    suggestion: 'Reconnectez-vous avec vos identifiants.',
    icon: 'fa-lock',
    severity: 'warning',
  },
  '403': {
    code: '403',
    titre: 'Accès refusé',
    signification:
      'Vous ne disposez pas des droits nécessaires pour consulter ou modifier cette ressource.',
    suggestion: 'Contactez votre administrateur si cet accès vous est nécessaire.',
    icon: 'fa-ban',
    severity: 'danger',
  },
  '404': {
    code: '404',
    titre: 'Page ou ressource introuvable',
    signification:
      "La page ou la ressource demandée n'existe pas ou a été déplacée.",
    suggestion: "Vérifiez l'adresse saisie ou revenez à l'accueil.",
    icon: 'fa-compass',
    severity: 'warning',
  },
  '408': {
    code: '408',
    titre: "Délai d'attente dépassé",
    signification:
      'Le serveur ou la base de données a mis trop de temps à répondre à votre requête.',
    suggestion: 'Vérifiez votre connexion puis réessayez dans quelques instants.',
    icon: 'fa-clock',
    severity: 'warning',
    canRetry: true,
  },
  '409': {
    code: '409',
    titre: 'Conflit de données',
    signification:
      'Cette opération entre en conflit avec des données déjà enregistrées en base.',
    suggestion:
      'Actualisez les données avant de recommencer ou vérifiez les éventuels doublons.',
    icon: 'fa-code-branch',
    severity: 'warning',
    canRetry: true,
  },
  '422': {
    code: '422',
    titre: 'Données non valides',
    signification:
      'Les données envoyées sont incomplètes ou ne respectent pas les règles attendues.',
    suggestion: 'Corrigez les champs du formulaire puis soumettez-le à nouveau.',
    icon: 'fa-file-alt',
    severity: 'info',
  },
  '429': {
    code: '429',
    titre: 'Serveur surchargé',
    signification:
      'Trop de requêtes ont été envoyées simultanément vers le serveur ou la base de données.',
    suggestion: 'Patientez quelques secondes avant de relancer votre action.',
    icon: 'fa-tachometer-alt',
    severity: 'danger',
    canRetry: true,
  },
  '500': {
    code: '500',
    titre: 'Erreur interne du serveur',
    signification:
      'Une erreur inattendue est survenue côté serveur lors du traitement de votre demande.',
    suggestion:
      'Réessayez dans quelques instants ou contactez le support technique si le problème persiste.',
    icon: 'fa-server',
    severity: 'danger',
    canRetry: true,
  },
  '502': {
    code: '502',
    titre: 'Passerelle invalide',
    signification:
      "Le serveur a reçu une réponse invalide d'un service distant ou de la base de données.",
    suggestion: 'Patientez quelques instants puis réessayez.',
    icon: 'fa-plug',
    severity: 'danger',
    canRetry: true,
  },
  '503': {
    code: '503',
    titre: 'Service ou base de données indisponible',
    signification:
      'Le service ou la base de données est temporairement indisponible, en maintenance ou surchargé.',
    suggestion: 'Veuillez réessayer ultérieurement.',
    icon: 'fa-tools',
    severity: 'danger',
    canRetry: true,
  },
  '504': {
    code: '504',
    titre: 'Temps de réponse expiré',
    signification:
      "Le serveur n'a pas reçu de réponse à temps de la base de données.",
    suggestion: 'Réessayez dans quelques instants.',
    icon: 'fa-hourglass-end',
    severity: 'danger',
    canRetry: true,
  },
  '0': {
    code: 'ERR',
    titre: 'Connexion impossible',
    signification:
      'Impossible de joindre le serveur ou la base de données pour le moment.',
    suggestion:
      'Vérifiez que le serveur backend est démarré et contrôlez votre connexion réseau puis réessayez.',
    icon: 'fa-wifi',
    severity: 'danger',
    canRetry: true,
  },
};

/** Clé de stockage en session pour conserver le contexte d'erreur après redirection */
const STORAGE_KEY_LAST_ERROR = 'parcours_last_error';

/**
 * Service centralisé de gestion et de redirection vers la page d'erreur (/erreur ou /parcours/erreur).
 * Utilise Injector en chargement paresseux pour Router afin d'éviter toute dépendance circulaire
 * avec HttpInterceptor et ErrorHandler.
 */
@Injectable({
  providedIn: 'root',
})
export class ErrorHandlingService {
  private lastError: IErrorDetails | null = null;
  private lastRedirectTimestamp = 0;

  constructor(private injector: Injector, private ngZone: NgZone) {}

  /**
   * Retourne les détails de la dernière erreur enregistrée (mémoire ou sessionStorage).
   */
  getLastError(): IErrorDetails | null {
    if (this.lastError) {
      return this.lastError;
    }
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY_LAST_ERROR);
      if (raw) {
        return JSON.parse(raw) as IErrorDetails;
      }
    } catch {
      // Ignore les erreurs d'accès au sessionStorage
    }
    return null;
  }

  /**
   * Efface le contexte de la dernière erreur enregistrée.
   */
  clearLastError(): void {
    this.lastError = null;
    try {
      sessionStorage.removeItem(STORAGE_KEY_LAST_ERROR);
    } catch {
      // Ignore
    }
  }

  /**
   * Résout un code ou une clé du catalogue en objet IErrorDetails complet.
   */
  resolveError(codeOrKey: string): IErrorDetails {
    const normalized = (codeOrKey || '').trim();
    const upperKey = normalized.toUpperCase();

    if (CATALOGUE_ERREURS[normalized]) {
      return { ...CATALOGUE_ERREURS[normalized] };
    }
    if (CATALOGUE_ERREURS[upperKey]) {
      return { ...CATALOGUE_ERREURS[upperKey] };
    }

    // Recherche par valeur du champ "code" (ex: "BD-404", "FORM", "BD-VIDE")
    const matchByCode = Object.values(CATALOGUE_ERREURS).find(
      (entry) => entry.code.toUpperCase() === upperKey
    );
    if (matchByCode) {
      return { ...matchByCode };
    }

    const numericCode = Number(normalized);
    const severity: IErrorDetails['severity'] =
      !isNaN(numericCode) && numericCode >= 500
        ? 'danger'
        : !isNaN(numericCode) && numericCode >= 400
          ? 'warning'
          : 'info';

    return {
      code: normalized || '404',
      titre: normalized ? `Erreur ${normalized}` : 'Erreur inattendue',
      signification:
        'Une erreur est survenue lors du traitement de votre demande.',
      suggestion:
        "Revenez à la page précédente ou à l'accueil, puis réessayez.",
      icon: 'fa-exclamation-triangle',
      severity,
      canRetry: severity === 'danger',
    };
  }

  /**
   * Redirige vers la page d'erreur (NotFoundComponent) avec le contexte complet.
   * Protège contre les boucles de redirection si on est déjà sur une page d'erreur.
   */
  redirectToError(codeOrKey: string, overrides?: Partial<IErrorDetails>): void {
    const router = this.injector.get(Router);
    const currentUrl = router.url || '';

    // Évite toute boucle infinie ou rafale de redirections simultanées
    const now = Date.now();
    if (
      currentUrl.includes('/erreur') ||
      now - this.lastRedirectTimestamp < 800
    ) {
      return;
    }
    this.lastRedirectTimestamp = now;

    const base = this.resolveError(codeOrKey);
    const details: IErrorDetails = {
      ...base,
      ...overrides,
      sourceUrl: overrides?.sourceUrl ?? currentUrl,
    };

    // Enregistre le contexte en mémoire et en sessionStorage
    this.lastError = details;
    try {
      sessionStorage.setItem(STORAGE_KEY_LAST_ERROR, JSON.stringify(details));
    } catch {
      // Ignore
    }

    // Reste dans le layout /parcours si l'utilisateur est authentifié
    const targetPrefix = this.estConnecte() ? '/parcours/erreur' : '/erreur';
    const routeCode = encodeURIComponent(codeOrKey || details.code || '404');

    this.ngZone.run(() => {
      router.navigate([targetPrefix, routeCode], {
        state: details,
        replaceUrl: false,
      });
    });
  }

  /**
   * Cas métier : tentative de modification ou d'affichage d'un élément dont l'ID n'existe pas en BD.
   */
  handleNotFoundEntity(ressource?: string, id?: string | null): void {
    const labelRessource = ressource ? ` (${ressource})` : '';
    const labelId = id ? ` « ${id} »` : '';
    const detail = ressource || id
      ? `Élément demandé : ${ressource || 'ressource'}${id ? ` — ID ${id}` : ''}`
      : undefined;

    this.redirectToError('DATA_NOT_FOUND', {
      signification: `L'identifiant${labelId} de l'élément${labelRessource} que vous essayez de modifier ou d'afficher n'existe pas dans votre base de données.`,
      detail,
    });
  }

  /**
   * Cas métier : une donnée manquante ou une erreur technique empêche l'affichage correct d'un formulaire.
   */
  handleFormRenderError(contexte?: string, detail?: string): void {
    const signification = contexte
      ? `Un élément manquant ou invalide empêche l'affichage correct du formulaire (${contexte}).`
      : CATALOGUE_ERREURS['FORM_ERROR'].signification;

    this.redirectToError('FORM_ERROR', {
      signification,
      detail: detail ? this.tronquer(detail, 180) : undefined,
    });
  }

  /**
   * Cas métier : la base de données ne remonte aucune donnée pour une ressource attendue.
   */
  handleEmptyDatabase(ressource?: string): void {
    const signification = ressource
      ? `La base de données ne remonte actuellement aucune donnée pour « ${ressource} ».`
      : CATALOGUE_ERREURS['DB_EMPTY'].signification;

    this.redirectToError('DB_EMPTY', {
      signification,
      detail: ressource ? `Ressource concernée : ${ressource}` : undefined,
    });
  }

  /**
   * Cas métier : base de données ou serveur surchargé / délai expiré.
   */
  handleDatabaseOverload(detail?: string, code: string = 'DB_OVERLOAD'): void {
    this.redirectToError(code, {
      titre: CATALOGUE_ERREURS['DB_OVERLOAD'].titre,
      signification: CATALOGUE_ERREURS['DB_OVERLOAD'].signification,
      suggestion: CATALOGUE_ERREURS['DB_OVERLOAD'].suggestion,
      detail: detail ? this.tronquer(detail, 180) : undefined,
      icon: 'fa-tachometer-alt',
      severity: 'danger',
      canRetry: true,
    });
  }

  /**
   * Analyse centralisée d'une erreur HTTP et redirection adaptée vers NotFoundComponent.
   */
  handleHttpError(
    error: HttpErrorResponse,
    requestUrl?: string,
    method: string = 'GET'
  ): void {
    const url = requestUrl || error.url || '';

    // Ne jamais interrompre la navigation pour des fichiers statiques (i18n, images, etc.)
    if (this.estRessourceStatique(url)) {
      return;
    }

    const router = this.injector.get(Router);
    const currentUrl = router.url || '';
    const status = error.status;

    // Sur les écrans d'authentification, laisse le composant gérer les erreurs d'identifiants (400/401/404)
    const surEcranAuth =
      currentUrl.startsWith('/login') ||
      currentUrl.startsWith('/requestPassword') ||
      currentUrl.startsWith('/resetPassword');
    if (surEcranAuth && (status === 400 || status === 401 || status === 404)) {
      return;
    }

    const backendMessage = this.extraireMessageBackend(error);
    const entityInfo = this.extraireRessourceEtId(url);

    // 1. Surcharge serveur / BD ou délai d'attente dépassé
    if (
      status === 429 ||
      status === 503 ||
      status === 504 ||
      status === 408 ||
      this.indiqueSurchargeBD(backendMessage)
    ) {
      this.handleDatabaseOverload(
        backendMessage || (entityInfo.ressource ? `Ressource : ${entityInfo.ressource}` : undefined),
        status > 0 ? String(status) : 'DB_OVERLOAD'
      );
      return;
    }

    // 2. Erreur 404 sur une recherche par identifiant -> élément absent de la BD
    if (status === 404 && method.toUpperCase() === 'GET' && entityInfo.id) {
      this.handleNotFoundEntity(entityInfo.ressource, entityInfo.id);
      return;
    }

    // 3. Erreur 404 sur un endpoint de collection / route API introuvable
    if (status === 404) {
      this.redirectToError('404', {
        titre: 'Ressource API introuvable',
        signification:
          "La ressource demandée au serveur n'existe pas ou son adresse est introuvable.",
        suggestion:
          "Vérifiez que l'endpoint backend est disponible ou retournez à l'accueil.",
        detail: entityInfo.cheminCourt
          ? `Requête : ${method.toUpperCase()} ${entityInfo.cheminCourt}`
          : undefined,
        canRetry: true,
      });
      return;
    }

    // 4. Serveur ou BD injoignable (status 0)
    if (status === 0) {
      this.redirectToError('0', {
        detail: entityInfo.ressource
          ? `Impossible de contacter le service (${entityInfo.ressource})`
          : undefined,
      });
      return;
    }

    // 5. Autres erreurs HTTP (400, 401, 403, 409, 422, 500, 502, etc.)
    this.redirectToError(String(status), {
      detail:
        backendMessage ||
        (entityInfo.cheminCourt
          ? `Requête : ${method.toUpperCase()} ${entityInfo.cheminCourt}`
          : undefined),
    });
  }

  /**
   * Extrait le nom lisible de la ressource et un éventuel identifiant depuis une URL d'API.
   * Ex: "http://localhost:8684/documentparcours/documents/42" -> { ressource: "documents", id: "42" }
   */
  extraireRessourceEtId(url: string): {
    ressource?: string;
    id?: string;
    cheminCourt?: string;
  } {
    if (!url) {
      return {};
    }

    const sansQuery = url.split('?')[0].replace(/\/+$/, '');
    // Retire le protocole, l'hôte et les préfixes courants ("documentparcours/", "api/")
    const cheminCourt = sansQuery
      .replace(/^https?:\/\/[^/]+\/?/i, '')
      .replace(/^(documentparcours|api)\//i, '');

    const segments = cheminCourt.split('/').filter(Boolean);
    if (segments.length === 0) {
      return { cheminCourt };
    }

    // Cas particulier des endpoints à 2 segments connus sans ID final
    const collectionsDeuxSegments = new Set([
      'exemplaire/exemplaires',
      'personnes/personnesphysique',
      'personnes/personnes',
    ]);
    const cheminLower = cheminCourt.toLowerCase();
    if (collectionsDeuxSegments.has(cheminLower)) {
      return { ressource: segments[segments.length - 1], cheminCourt };
    }

    // Cas d'un ID après une collection à 2 segments (ex: exemplaire/exemplaires/123)
    if (segments.length >= 3) {
      const prefixeDeux = `${segments[0]}/${segments[1]}`.toLowerCase();
      if (collectionsDeuxSegments.has(prefixeDeux)) {
        return {
          ressource: segments[1],
          id: segments[2],
          cheminCourt,
        };
      }
    }

    // Cas standard à 2 segments : <collection>/<id> (hors sous-routes métier connues)
    const sousRoutesNonId = new Set([
      'etats-possibles',
      'etapes',
      'login',
      'menu',
      'reset-password',
    ]);
    if (
      segments.length === 2 &&
      !sousRoutesNonId.has(segments[1].toLowerCase())
    ) {
      return {
        ressource: segments[0],
        id: segments[1],
        cheminCourt,
      };
    }

    return {
      ressource: segments[0],
      cheminCourt,
    };
  }

  /**
   * Indique si l'URL correspond à un fichier statique (traductions, images, styles...).
   */
  estRessourceStatique(url: string): boolean {
    if (!url) {
      return false;
    }
    return (
      url.includes('/assets/') ||
      url.startsWith('assets/') ||
      /\.(json|png|jpg|jpeg|svg|ico|css|woff2?|ttf)(\?.*)?$/i.test(url)
    );
  }

  /**
   * Extrait un message court et lisible depuis la réponse d'erreur du backend.
   */
  private extraireMessageBackend(error: HttpErrorResponse): string | undefined {
    const body = error.error;
    if (!body) {
      return undefined;
    }
    if (typeof body === 'string') {
      // Ignore les pages HTML complètes renvoyées par un serveur
      if (body.trim().startsWith('<')) {
        return undefined;
      }
      return this.tronquer(body.trim(), 160);
    }
    const candidate = body.message || body.error || body.detail;
    return typeof candidate === 'string' && candidate.trim()
      ? this.tronquer(candidate.trim(), 160)
      : undefined;
  }

  /**
   * Détecte les mots-clés caractéristiques d'une surcharge ou d'un délai dépassé en BD.
   */
  private indiqueSurchargeBD(message?: string): boolean {
    if (!message) {
      return false;
    }
    return /overload|surcharg|too many|pool|timeout|timed out|connection refused|lock wait/i.test(
      message
    );
  }

  private tronquer(texte: string, max: number): string {
    return texte.length > max ? texte.slice(0, max - 1) + '…' : texte;
  }

  private estConnecte(): boolean {
    try {
      return !!localStorage.getItem('currentUser');
    } catch {
      return false;
    }
  }
}
