import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { GlobalVariables } from 'src/globalVariables';

/**
 * Représente un code-barre ou QR code individuel retourné par l'API parcours_scan.
 */
export interface DecodedCodeItem {
  text: string;
  format: string;
  engine: string;
}

/**
 * État global du scanner retourné par les endpoints de cycle de vie
 * (/createMediaStream, /stopScanner, /closeScanner, /toggleScanner).
 */
export interface ScannerStateResponse {
  isCameraOpen: boolean;
  isScanning: boolean;
  autoCloseOnScan: boolean;
  multipleScan: boolean;
  mediaStreamActive: boolean;
  code?: string | null;
  scannedData?: string | null;
  scannedDataList: string[];
  message: string;
}

/**
 * Réponse retournée par les endpoints de lecture (/scanCode, /scanMultipleCodes, /scanFile).
 */
export interface ScanResultResponse extends ScannerStateResponse {
  detected: boolean;
  format?: string | null;
  codes: DecodedCodeItem[];
}

/**
 * Réponse retournée par les endpoints /getCode, /setCode et /clearCode.
 */
export interface CodeResponse {
  code?: string | null;
  scannedData?: string | null;
  scannedDataList: string[];
  isCameraOpen: boolean;
  isScanning: boolean;
}

/**
 * Service Angular centralisant :
 *  1. Le flux réactif local (`code`, `setCode`, `getCode`, `clearCode`) utilisé par tous
 *     les composants consommateurs (`list-patients`, `list-personnels`, `list-ressources`,
 *     `new-exemplaire`, `new-ressource`, `modal-choix-personne`).
 *  2. La communication HTTP vers le nouveau service Python `parcours_scan`
 *     dont l'URL est configurée dans `GlobalVariables.apiParcoursScan`.
 */
@Injectable({
  providedIn: 'root',
})
export class ModalCodebarreService {
  // Sujet RxJS conservé à l'identique pour diffuser le code lu vers les composants Angular abonnés
  private code: Subject<string | undefined> = new Subject<string | undefined>();

  constructor(private http: HttpClient, private param: GlobalVariables) {}

  // =========================================================================
  // Diffusion locale du code scanné (compatibilité complète avec l'existant)
  // =========================================================================

  /**
   * Diffuse un nouveau code scanné à tous les composants abonnés à `getCode()`.
   * @param data Valeur textuelle du code-barre ou QR code lu.
   */
  setCode(data: string): void {
    this.code.next(data);
  }

  /**
   * Retourne un Observable permettant de recevoir chaque code-barre / QR code lu.
   */
  getCode(): Observable<string | undefined> {
    return this.code.asObservable();
  }

  /**
   * Réinitialise le code diffusé à une chaîne vide.
   */
  clearCode(): void {
    this.code.next('');
  }

  // =========================================================================
  // Redirection vers le service Python `parcours_scan`
  // =========================================================================

  /**
   * Initialise une session de scan côté serveur `parcours_scan`.
   * Appelle `POST {apiParcoursScan}createMediaStream`.
   */
  createMediaStream(
    autoCloseOnScan: boolean = false,
    multipleScan: boolean = true,
    useLocalCamera: boolean = false,
    cameraIndex: number = 0
  ): Observable<ScannerStateResponse> {
    return this.http.post<ScannerStateResponse>(
      this.param.apiParcoursScan + 'createMediaStream',
      {
        autoCloseOnScan,
        multipleScan,
        useLocalCamera,
        cameraIndex,
      }
    );
  }

  /**
   * Envoie une image (frame vidéo en Base64) au service `parcours_scan`
   * pour décoder un code unique (code-barre ou QR code).
   * Appelle `POST {apiParcoursScan}scanCode`.
   */
  scanCode(imageBase64: string): Observable<ScanResultResponse> {
    return this.http.post<ScanResultResponse>(
      this.param.apiParcoursScan + 'scanCode',
      {
        imageBase64,
        multipleScan: false,
      }
    );
  }

  /**
   * Envoie une image (frame vidéo en Base64) au service `parcours_scan`
   * en mode scan continu / multiple.
   * Appelle `POST {apiParcoursScan}scanMultipleCodes`.
   */
  scanMultipleCodes(
    imageBase64: string,
    autoCloseOnScan: boolean = false
  ): Observable<ScanResultResponse> {
    return this.http.post<ScanResultResponse>(
      this.param.apiParcoursScan + 'scanMultipleCodes',
      {
        imageBase64,
        autoCloseOnScan,
        multipleScan: true,
      }
    );
  }

  /**
   * Envoie directement un fichier image (PNG, JPEG...) au service `parcours_scan`.
   * Appelle `POST {apiParcoursScan}scanFile`.
   */
  scanFile(
    file: File,
    multipleScan: boolean = true,
    autoCloseOnScan: boolean = false
  ): Observable<ScanResultResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('multipleScan', String(multipleScan));
    formData.append('autoCloseOnScan', String(autoCloseOnScan));

    return this.http.post<ScanResultResponse>(
      this.param.apiParcoursScan + 'scanFile',
      formData
    );
  }

  /**
   * Bascule l'état actif/inactif du scanner sur `parcours_scan`.
   * Appelle `POST {apiParcoursScan}toggleScanner`.
   */
  toggleScanner(
    multipleScan?: boolean,
    useLocalCamera: boolean = false
  ): Observable<ScannerStateResponse> {
    return this.http.post<ScannerStateResponse>(
      this.param.apiParcoursScan + 'toggleScanner',
      {
        multipleScan,
        useLocalCamera,
      }
    );
  }

  /**
   * Arrête la session de scan sur le service `parcours_scan`.
   * Appelle `POST {apiParcoursScan}stopScanner`.
   */
  stopScanner(): Observable<ScannerStateResponse> {
    return this.http.post<ScannerStateResponse>(
      this.param.apiParcoursScan + 'stopScanner',
      {}
    );
  }

  /**
   * Ferme le scanner sur le service `parcours_scan`.
   * Appelle `POST {apiParcoursScan}closeScanner`.
   */
  closeScanner(): Observable<ScannerStateResponse> {
    return this.http.post<ScannerStateResponse>(
      this.param.apiParcoursScan + 'closeScanner',
      {}
    );
  }

  /**
   * Récupère le dernier code stocké sur le service `parcours_scan`.
   * Appelle `GET {apiParcoursScan}getCode`.
   */
  getRemoteCode(): Observable<CodeResponse> {
    return this.http.get<CodeResponse>(
      this.param.apiParcoursScan + 'getCode'
    );
  }

  /**
   * Enregistre manuellement un code sur le service `parcours_scan`.
   * Appelle `POST {apiParcoursScan}setCode`.
   */
  setRemoteCode(data: string): Observable<CodeResponse> {
    return this.http.post<CodeResponse>(
      this.param.apiParcoursScan + 'setCode',
      { data }
    );
  }

  /**
   * Réinitialise le code stocké sur le service `parcours_scan`.
   * Appelle `DELETE {apiParcoursScan}clearCode`.
   */
  clearRemoteCode(): Observable<CodeResponse> {
    return this.http.delete<CodeResponse>(
      this.param.apiParcoursScan + 'clearCode'
    );
  }
}
