import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { IStockPiezaResponse, IStockMovimientoResponse, IStockPiezaResumenResponse } from './models/stock.model';

import { TableDataService } from 'app/shared/services/table-data.service';

@Injectable({
  providedIn: 'root',
})
export class StockService {
  private readonly baseUrl = environment.server;

  constructor(
    private http: HttpClient,
    private tableDataService: TableDataService
  ) {}

  getPiezaStock(params?: any): Observable<IStockPiezaResponse> {
    const httpParams = this.tableDataService.buildHttpParams(params);
    return this.http.get<IStockPiezaResponse>(`${this.baseUrl}pieza/stock`, { params: httpParams });
  }

  getStockMovimientos(params?: any): Observable<IStockMovimientoResponse> {
    const httpParams = this.tableDataService.buildHttpParams(params);
    return this.http.get<IStockMovimientoResponse>(`${this.baseUrl}pieza/stock/movimiento`, { params: httpParams });
  }

  getTiposMovimientoStock(): Observable<{ status: string; data: string[] }> {
    return this.http.get<{ status: string; data: string[] }>(`${this.baseUrl}pieza/stock/movimiento/tipos`);
  }

  getStockPieza(idPieza: number): Observable<IStockPiezaResumenResponse> {
    return this.http.get<IStockPiezaResumenResponse>(`${this.baseUrl}pieza/stock/pieza/${idPieza}`);
  }

  registrarIngresoManual(payload: {
    idPieza: number;
    cantidad: number;
    fecha: string;
    observacion: string;
    origen: 'INGRESO_MANUAL' | 'DEVOLUCION_CLIENTE';
    idLotesOrigen: number[];
  }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}pieza/stock/movimiento/ingreso/manual`, payload);
  }

  registrarEgresoManual(payload: {
    idPieza: number;
    cantidad: number;
    fecha: string;
    observacion: string;
    asignaciones: { idPiezaStockLote: number; cantidad: number }[];
  }): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}pieza/stock/movimiento/egreso/manual`, payload);
  }
}
