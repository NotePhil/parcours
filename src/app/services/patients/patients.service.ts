import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { EMPTY, Observable, forkJoin, of, throwError } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { IPatient } from 'src/app/modele/Patient';
import { GlobalVariables } from 'src/globalVariables';
import { ErrorHandlingService } from '../errors/error-handling.service';
import { SKIP_ERROR_REDIRECT } from '../errors/http-error.interceptor';

@Injectable({
  providedIn: 'root',
})
export class PatientsService {
  selectedpersonnesRatacheess: IPatient[] = [];
  constructor(
    private http: HttpClient,
    private param: GlobalVariables,
    private errorHandlingService: ErrorHandlingService
  ) { }

  // Récupérer tous les patients
  getAllPatients(): Observable<IPatient[]> {
    return this.http.get<IPatient[]>(this.param.api + 'personnes/personnesphysique').pipe(map((x) => x));
  }
  // Récupérer tous les personnes
  getAllPersonnes(): Observable<any[]> {
    return this.http.get<any[]>(this.param.api + 'personnes/personnes').pipe(map((x) => x));
  }

  /**
   * Récupère un patient par son ID.
   * Si l'endpoint direct "personnes/personnesphysique/{id}" renvoie 404 ou vide
   * (route absente côté backend), bascule sur la recherche dans la liste en BD
   * avant de conclure que l'ID n'existe réellement pas.
   */
  getPatientById(id: string, redirectOnNotFound: boolean = true): Observable<IPatient> {
    if (!id || id === 'null' || id === 'undefined') {
      if (redirectOnNotFound) {
        this.errorHandlingService.handleNotFoundEntity('personnesphysique', id);
      }
      return EMPTY;
    }

    const urlDirecte = this.param.api + 'personnes/personnesphysique/' + id;
    const context = new HttpContext().set(SKIP_ERROR_REDIRECT, true);

    return this.http.get<IPatient>(urlDirecte, { context }).pipe(
      switchMap((patient) => {
        if (patient && Object.keys(patient).length > 0) {
          return of(patient);
        }
        return this.rechercherPatientEnRepli(id, redirectOnNotFound);
      }),
      catchError((error: HttpErrorResponse) => {
        // En cas de 404 sur la route directe, vérifie dans la liste complète avant de rediriger vers BD-404
        if (error.status === 404) {
          return this.rechercherPatientEnRepli(id, redirectOnNotFound);
        }
        if (redirectOnNotFound) {
          this.errorHandlingService.handleHttpError(error, urlDirecte, 'GET');
        }
        return throwError(() => error);
      })
    );
  }

  /**
   * Recherche de repli dans /personnes/personnesphysique puis /personnes/personnes.
   * Déclenche BD-404 uniquement si l'ID est réellement absent de la base de données.
   */
  private rechercherPatientEnRepli(id: string, redirectOnNotFound: boolean): Observable<IPatient> {
    return this.getAllPatients().pipe(
      switchMap((patients) => {
        const trouve = (patients || []).find((p) => String(p.id) === String(id));
        if (trouve) {
          return of(trouve);
        }
        return this.getAllPersonnes().pipe(
          switchMap((personnes) => {
            const personneTrouvee = (personnes || []).find(
              (p) => String(p.id) === String(id)
            ) as IPatient | undefined;
            if (personneTrouvee) {
              return of(personneTrouvee);
            }
            if (redirectOnNotFound) {
              this.errorHandlingService.handleNotFoundEntity('personnesphysique', id);
            }
            return EMPTY;
          })
        );
      })
    );
  }

  // Récupérer des patients par leur nom
  getPatientsByName(nom: string): Observable<IPatient[]> {
    return this.http.get<IPatient[]>(this.param.api + 'personnes/personnesphysique').pipe(
      map((x) => {
        return x.filter((p) => p.nom.toLowerCase().startsWith(nom));
      })
    );
  }

  // Récupérer des patients par leur nom ou leur ID
  getPatientsByNameOrId(query: string): Observable<IPatient[]> {
    return this.http.get<IPatient[]>(this.param.api + 'personnes/personnesphysique').pipe(
      map((patients) => {
        const lowerCaseQuery = query.toLowerCase();

        // Filtrer par ID, nom, prenom ou qrCodeValue (code-barre)
        return patients.filter(
          (p) =>
            (p.id && p.id.toString().toLowerCase().startsWith(lowerCaseQuery)) ||
            (p.nom && p.nom.toLowerCase().startsWith(lowerCaseQuery)) ||
            (p.prenom && p.prenom.toLowerCase().startsWith(lowerCaseQuery)) ||
            (p.qrCodeValue && p.qrCodeValue.toLowerCase().startsWith(lowerCaseQuery))
        );
      })
    );
  }

  getPatientsByQrcode(query: string): Observable<IPatient[]> {
    return this.http.get<IPatient[]>(this.param.api + 'personnes/personnesphysique').pipe(
      switchMap((patients) => {
        const lowerCaseQuery = query.toLowerCase();
        const matchingPatients = patients.filter((p) =>
          p.qrCodeValue && p.qrCodeValue.toLowerCase().startsWith(lowerCaseQuery)
        );

        console.log("Matching patients by QR code:", matchingPatients);

        // Get all patients who have matchingPatients in their personnesRatachees
        const attachedPatients$ = matchingPatients.map((patient) =>
          this.getPatientsWithPersonnesRatachees(patient.id!)
        );

        return forkJoin([of(matchingPatients), ...attachedPatients$]).pipe(
          map((results) => {
            const allPatients = results.flat();
            // Remove duplicates
            const uniquePatients = allPatients.filter(
              (patient, index, self) =>
                index === self.findIndex((p) => p.id === patient.id)
            );

            console.log("All patients including related patients:", allPatients);
            console.log("Unique patients:", uniquePatients);

            return uniquePatients;
          })
        );
      })
    );
  }

  // Helper method to get all patients who have a specific patient ID in their personnesRatachees
  private getPatientsWithPersonnesRatachees(personId: string): Observable<IPatient[]> {
    return this.getAllPersonnes().pipe(
      map((personnes) => {
        const relatedPatients = personnes.filter((personne) =>
          personne.personnesRatachees?.some((p: any) => p.id === personId)
        );
        return relatedPatients;
      })
    );
  }


  // Ajouter un patient
  ajouterPatient(patient: IPatient) {
    return this.http.post(this.param.api + 'personnes/personnesphysique', patient);
  }

  getPatientpersonnesRatacheess(id: string): Observable<IPatient[]> {
    return this.getPatientById(id).pipe(
      switchMap((patient) => {
        if (patient.personnesRatachees && patient.personnesRatachees.length > 0) {
          const personnesRatacheessRequests = patient.personnesRatachees.map((person) =>
            this.getPatientById(person.id!)
          );
          return forkJoin(personnesRatacheessRequests);
        } else {
          return of([]);
        }
      })
    );
  }

  addSelectedpersonnesRatachees(personnesRatachees: IPatient) {
    // Check if the personnesRatachees is already in the array
    const index = this.selectedpersonnesRatacheess.findIndex((a) => a.id === personnesRatachees.id);
    if (index === -1) {
      this.selectedpersonnesRatacheess.push(personnesRatachees); // Add personnesRatachees if not already present
    }
  }

  // Method to remove selected personnesRatachees
  removeSelectedpersonnesRatachees(personnesRatachees: IPatient) {
    this.selectedpersonnesRatacheess = this.selectedpersonnesRatacheess.filter((a) => a.id !== personnesRatachees.id);
  }
}
