import { Injectable } from "@angular/core";

@Injectable({
    providedIn: 'root',
  })
export class GlobalVariables {
    api: string = "http://localhost:8684/documentparcours/";
    apiExemplaire: string = "http://localhost:8685/exemplaireparcours/";
    // api: string = "http://localhost:4200/parcours/";
}