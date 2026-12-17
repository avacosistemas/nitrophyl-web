import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, catchError, Observable, throwError, map } from 'rxjs';
import { environment } from 'environments/environment';
import {
  ILot,
  ILotResponse,
  ILotsResponse,
  ILotResponseAutocomplete,
  IInformeLoteResponse,
  IRegistroEnvio,
  IRegistroEnvioResponse,
  ILotObservation,
  ILotObservationResponse
} from 'app/modules/abm/abm-lots/lot.interface';
import { IResponse } from '../../../shared/models/response.interface';

@Injectable({
  providedIn: 'root',
})
export class LotService {
  public drawer$: Observable<boolean>;
  public drawerEdit$: Observable<boolean>;
  private readonly _apiUrl: string = `${environment.server}`;
  private readonly _apiUrlLotes: string = `${environment.server}lotes`;
  private readonly _url: string = `${environment.server}lote`;
  private readonly _urlCount: string = `${environment.server}lote/count`;
  private readonly _urlMonitor: string = `${environment.server}lote/monitor`;
  private readonly _urlCountMonitor: string = `${environment.server}lote/monitor/count`;
  private readonly _urlObservation: string = `${environment.server}lote/observacion`;
  private readonly _drawer: BehaviorSubject<boolean>;
  private readonly _drawerEdit: BehaviorSubject<boolean>;

  constructor(private readonly http: HttpClient) {
    this._drawer = new BehaviorSubject<boolean>(false);
    this.drawer$ = this._drawer.asObservable();
    this._drawerEdit = new BehaviorSubject<boolean>(false);
    this.drawerEdit$ = this._drawerEdit.asObservable();
  }

  public get(): Observable<ILotsResponse> {
    return this.http.get<ILotsResponse>(this._url + '?asc=false&idx=nroLote');
  }

  public read(id): Observable<ILotResponse> {
    return this.http.get<ILotResponse>(this._url + '/' + parseInt(id));
  }

  public getMonitor(): Observable<ILotsResponse> {
    return this.http.get<ILotsResponse>(this._urlMonitor);
  }

  public getByFilter(formula: string, lot: string, fechaDesde: string, fechaHasta: string, estado: string, rows, first, idx, asc): Observable<ILotsResponse> {
    let url = this._url + '?asc=' + asc + '&idx=' + idx + '&pageSize=' + rows + '&page=' + first;

    if (formula != null && formula != '') {
      url = url + '&idFormula=' + formula;
    }
    if (lot != null && lot != '') {
      url = url + '&nroLote=' + lot;
    }
    if (fechaDesde != null && fechaDesde != '') {
      url = url + '&fechaDesde=' + fechaDesde;
    }
    if (fechaHasta != null && fechaHasta != '') {
      url = url + '&fechaHasta=' + fechaHasta;
    }
    if (estado != null && estado != '') {
      url = url + '&estado=' + estado;
    }

    return this.http.get<ILotsResponse>(url);
  }

  public countByFilter(formula: string, lot: string, fechaDesde: string, fechaHasta: string, estado: string, rows, first, idx, asc): Observable<IResponse<number>> {
    let url = this._urlCount + '?asc=' + asc + '&idx=' + idx + '&pageSize=' + rows + '&page=' + first;

    if (formula != null && formula != '') {
      url = url + '&idFormula=' + formula;
    }

    if (lot != null && lot != '') {
      url = url + '&nroLote=' + lot;
    }

    if (fechaDesde != null && fechaDesde != '') {
      url = url + '&fechaDesde=' + fechaDesde;
    }

    if (fechaHasta != null && fechaHasta != '') {
      url = url + '&fechaHasta=' + fechaHasta;
    }

    if (estado != null && estado != '') {
      url = url + '&estado=' + estado;
    }

    return this.http.get<IResponse<number>>(url);
  }
  public put(lot: ILot): Observable<ILotResponse> {
    return this.http.put<ILotResponse>(this._url + '/update/' + lot.id, lot);
  }

  public post(lot: ILot): Observable<ILotResponse> {
    return this.http.post<ILotResponse>(this._url, lot);
  }

  public approve(
    id: number,
    body: { estado: string; observaciones: string; fecha: string }
  ): Observable<ILotResponse> {
    return this.http.put<ILotResponse>(`${this._url}/aprobar/${id}`, body);
  }

  public hasEnsayos(
    id: number
  ): Observable<IResponse<Boolean>> {
    return this.http.get<IResponse<Boolean>>(`${this._url}/hasEnsayos/${id}`);
  }

  public reject(id: number, observaciones: string, fecha: string): Observable<ILotResponse> {
    return this.http.put<ILotResponse>(`${this._url}/rechazar/${id}`, {
      observaciones, fecha
    });
  }

  public toggleDrawer(): void {
    this._drawer.next(!this._drawer.value);
  }

  public delete(id: number): Observable<ILotResponse> {
    return this.http.delete<ILotResponse>(`${this._url}/${id}`);
  }

  public toggleDrawerEdit(): void {
    this._drawerEdit.next(!this._drawerEdit.value);
  }

  getLotes(): Observable<ILotResponseAutocomplete> {
    return this.http.get<ILotResponseAutocomplete>(`${this._apiUrlLotes}/autocomplete`);
  }

  getInformeLote(id: string): Observable<IInformeLoteResponse> {
    return this.http.get<IInformeLoteResponse>(`${this._url}/${id}`);
  }

  getLotesByNroLote(nroLote: string): Observable<ILotResponseAutocomplete> {
    const url = `${this._apiUrlLotes}/autocomplete?estados=APROBADO&estados=APROBADO_OBSERVADO&nroLote=${nroLote}`;
    return this.http.get<ILotResponseAutocomplete>(url);
  }

  getLotesByFormula(idFormula: number): Observable<ILotResponseAutocomplete> {
    return this.http.get<ILotResponseAutocomplete>(`${this._url}/formula`, {
      params: new HttpParams().set('idFormula', idFormula.toString()),
    });
  }

  getInformeCalidad(idCliente: number, idLote: string, observacionesInforme: string = ''): Observable<any> {
    const params = new HttpParams()
      .set('idCliente', idCliente)
      .set('idLote', idLote)
      .set('observacionesInforme', observacionesInforme);

    const url = `${this._apiUrl}loteReporte`;

    return this.http.get<any>(url, { params }).pipe(
      catchError((error) => {
        console.error('Error al obtener el informe', error);
        return throwError(error);
      })
    );
  }

  public getByFilterMonitor(formula: string, lot: string, fechaDesde: string, fechaHasta: string, rows, first, idx, asc): Observable<ILotsResponse> {
    var url = this._url + "?asc=" + asc + "&idx=" + idx + "&pageSize=" + rows + "&page=" + first;

    if (formula != null && formula != "") {
      url = url + "&idFormula=" + formula;
    }
    if (lot != null && lot != "") {
      url = url + "&nroLote=" + lot;
    }
    if (fechaDesde != null && fechaDesde != "") {
      url = url + "&fechaDesde=" + fechaDesde;
    }
    if (fechaHasta != null && fechaHasta != "") {
      url = url + "&fechaHasta=" + fechaHasta;
    }

    return this.http.get<ILotsResponse>(url);
  }

  public countByFilterMonitor(formula: string, lot: string, fechaDesde: string, fechaHasta: string, rows, first, idx, asc): Observable<IResponse<number>> {
    let url = this._urlCountMonitor + '?asc=' + asc + '&idx=' + idx + '&pageSize=' + rows + '&page=' + first;

    if (formula != null && formula != '') {
      url = url + '&idFormula=' + formula;
    }

    if (lot != null && lot != '') {
      url = url + '&nroLote=' + lot;
    }

    if (fechaDesde != null && fechaDesde != '') {
      url = url + '&fechaDesde=' + fechaDesde;
    }

    if (fechaHasta != null && fechaHasta != '') {
      url = url + '&fechaHasta=' + fechaHasta;
    }

    return this.http.get<IResponse<number>>(url);
  }

  enviarInformePorCorreo(idCliente: number, idLote: string, archivos: any[] = [], observaciones: string = '', observacionesInforme: string = ''): Observable<any> {
    const body = {
      idCliente: idCliente,
      idLote: idLote,
      observaciones: observaciones,
      observacionesInforme: observacionesInforme,
      archivos: archivos
    };

    const url = `${this._apiUrl}loteReporte/enviar`;
    return this.http.post<any>(url, body);
  }


  uploadGrafico(payload: any): Observable<any> {
    const url = `${environment.server}lote/grafico`;
    return this.http.post(url, payload);
  }

  getGraficosLote(idLote: number): Observable<any> {
    const url = `${this._url}/graficos?idLote=${idLote}`;
    return this.http.get<any>(url);
  }

  downloadGrafico(idLote: number): Observable<string> {
    const url = `${environment.server}lote/grafico?idLoteGrafico=${idLote}`;
    return this.http.get(url, { responseType: 'text' })
      .pipe(
        map((response: string) => {
          const jsonResponse = JSON.parse(response);
          return jsonResponse.data.archivo;
        })
      );
  }

  getRegistroEnvios(params: any): Observable<IRegistroEnvioResponse> {
    let httpParams = new HttpParams();
    const queryParams: any = { ...params };

    if (queryParams.pageSize === undefined && queryParams.rows !== undefined) {
      queryParams.pageSize = queryParams.rows;
    }
    if (queryParams.page === undefined) {
      if (queryParams.pageIndex !== undefined) {
        queryParams.page = queryParams.pageIndex;
      } else if (queryParams.first !== undefined) {
        const size = queryParams.pageSize || queryParams.rows || 10;
        queryParams.page = Math.floor(queryParams.first / size);
      }
    }

    delete queryParams.first;
    delete queryParams.rows;
    delete queryParams.pageIndex;

    Object.keys(queryParams).forEach(key => {
      if (queryParams[key] !== null && queryParams[key] !== undefined && queryParams[key] !== '') {
        httpParams = httpParams.set(key, queryParams[key]);
      }
    });

    const url = `${environment.server}registroEnvioInformeCalidad`;
    return this.http.get<IRegistroEnvioResponse>(url, { params: httpParams });
  }

  public deleteGrafico(idGraficoprueba: number): Observable<ILotResponse> {
    return this.http.delete<ILotResponse>(`${this._url}/graficos/${idGraficoprueba}`);
  }

  public getObservaciones(idLote: number): Observable<ILotObservationResponse> {
    return this.http.get<ILotObservationResponse>(`${this._urlObservation}/${idLote}`);
  }

  public createObservacion(observation: Partial<ILotObservation>): Observable<IResponse<any>> {
    return this.http.post<IResponse<any>>(this._urlObservation, observation);
  }

  public toggleObservacionCheck(idLoteObservacion: number): Observable<IResponse<any>> {
    return this.http.put<IResponse<any>>(`${this._urlObservation}/check/${idLoteObservacion}`, {});
  }
}
