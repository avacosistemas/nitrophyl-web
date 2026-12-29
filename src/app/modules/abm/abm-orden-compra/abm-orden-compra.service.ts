import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { environment } from 'environments/environment';
import { IOrdenCompra, IOrdenCompraApiResponse, IOrdenCompraCreateDTO, IOrdenCompraPendiente, IOrdenCompraPendientesParams } from './models/orden-compra.interface';

import { TableDataService } from 'app/shared/services/table-data.service';

@Injectable({
    providedIn: 'root'
})
export class AbmOrdenCompraService {
    private readonly apiUrl = `${environment.server}ordenCompra`;

    private _headerButtons = new BehaviorSubject<any[]>([]);
    headerButtons$ = this._headerButtons.asObservable();

    private _headerSubtitle = new BehaviorSubject<string>('');
    headerSubtitle$ = this._headerSubtitle.asObservable();

    private _headerTitle = new BehaviorSubject<string>('');
    headerTitle$ = this._headerTitle.asObservable();

    private _headerBreadcrumbs = new BehaviorSubject<any[]>([]);
    headerBreadcrumbs$ = this._headerBreadcrumbs.asObservable();

    private _actionTriggered = new Subject<string>();
    actionTriggered$ = this._actionTriggered.asObservable();

    constructor(
        private http: HttpClient,
        private tableDataService: TableDataService
    ) { }

    updateHeaderButtons(buttons: any[]): void { this._headerButtons.next(buttons); }
    updateHeaderSubtitle(subtitle: string): void { this._headerSubtitle.next(subtitle); }
    updateHeaderTitle(title: string): void { this._headerTitle.next(title); }
    updateHeaderBreadcrumbs(breadcrumbs: any[]): void { this._headerBreadcrumbs.next(breadcrumbs); }
    triggerAction(action: string): void { this._actionTriggered.next(action); }

    getOrdenesCompra(params: any): Observable<IOrdenCompraApiResponse<IOrdenCompra>> {
        const httpParams = this.tableDataService.buildHttpParams(params);
        return this.http.get<IOrdenCompraApiResponse<IOrdenCompra>>(this.apiUrl, { params: httpParams });
    }

    getOrdenesCompraPendientes(params: IOrdenCompraPendientesParams): Observable<IOrdenCompraApiResponse<IOrdenCompraPendiente>> {
        const httpParams = this.tableDataService.buildHttpParams(params);
        return this.http.get<IOrdenCompraApiResponse<IOrdenCompraPendiente>>(`${this.apiUrl}/pendientes`, { params: httpParams });
    }

    getOrdenCompra(id: number): Observable<any> {
        return this.http.get<any>(`${this.apiUrl}/${id}`);
    }

    createOrdenCompra(dto: IOrdenCompraCreateDTO): Observable<any> {
        return this.http.post<any>(this.apiUrl, dto);
    }

    updateOrdenCompra(id: number, dto: IOrdenCompraCreateDTO): Observable<any> {
        return this.http.put<any>(`${this.apiUrl}/${id}`, dto);
    }

    validarComprobante(idCliente: number, comprobante: string): Observable<boolean> {
        const params = new HttpParams()
            .set('cliente', idCliente.toString())
            .set('comprobante', comprobante);
        return this.http.get<boolean>(`${this.apiUrl}/comprobanteValido`, { params });
    }

    generarOrdenFabrica(id: number): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/generarOrdenFabrica/${id}`, {});
    }

    cancelOrdenCompra(id: number, observaciones: string): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/cancelar/${id}`, { observaciones });
    }

    getStockDisponible(idPieza: number): Observable<any> {
        return this.http.get<any>(`${environment.server}ordenFabricacion/stockDisponible/${idPieza}`);
    }

    asignarStock(idOrdenFabricacion: number, asignacion: { idPiezaStockLote: number; cantidad: number; observaciones: string }): Observable<any> {
        return this.http.post<any>(`${environment.server}ordenFabricacion/${idOrdenFabricacion}/asignarStock`, asignacion);
    }

    deleteOrdenCompra(id: number): Observable<any> {
        return this.http.delete<any>(`${this.apiUrl}/${id}`);
    }

    createOrdenCompraDetalle(dto: any): Observable<any> {
        return this.http.post<any>(`${environment.server}ordenCompraDetalle`, dto);
    }

    updateOrdenCompraDetalle(id: number, dto: any): Observable<any> {
        return this.http.put<any>(`${environment.server}ordenCompraDetalle/${id}`, dto);
    }

    deleteOrdenCompraDetalle(id: number): Observable<any> {
        return this.http.delete<any>(`${environment.server}ordenCompraDetalle/${id}`);
    }

    cancelarOrdenCompraDetalle(id: number, motivo: string): Observable<any> {
        return this.http.post<any>(`${environment.server}ordenCompraDetalle/${id}/cancelar`, { motivo });
    }

    createOrdenCompraDetallePedido(dto: any): Observable<any> {
        return this.http.post<any>(`${environment.server}ordenCompraDetallePedido`, dto);
    }

    updateOrdenCompraDetallePedido(id: number, dto: any): Observable<any> {
        return this.http.put<any>(`${environment.server}ordenCompraDetallePedido/${id}`, dto);
    }

    modificarCantidadPedido(id: number, cantidad: number, motivo: string): Observable<any> {
        return this.http.put<any>(`${environment.server}ordenCompraDetallePedido/${id}/cantidad`, { cantidad, motivo });
    }

    deleteOrdenCompraDetallePedido(id: number): Observable<any> {
        return this.http.delete<any>(`${environment.server}ordenCompraDetallePedido/${id}`);
    }
    
    getPiezas(idCliente?: number | null, soloDelCliente: boolean = true): Observable<any> {
        let params = new HttpParams().set('soloDelCliente', soloDelCliente.toString());
        if (idCliente) params = params.set('idCliente', idCliente.toString());
        return this.http.get<any>(`${environment.server}piezas/paraFabricacion`, { params });
    }

    getPiezaCotizacion(idPieza: number, idCliente: number | null): Observable<any> {
        return this.http.get<any>(`${environment.server}piezas/cotizacion/${idPieza}/${idCliente}`);
    }

    getPiezasCombo(idCliente?: number | null, nombre?: string, soloDelCliente: boolean = false): Observable<any> {
        let params = new HttpParams();
        if (idCliente) params = params.set('idCliente', idCliente.toString());
        if (nombre) params = params.set('nombre', nombre);
        params = params.set('soloDelCliente', soloDelCliente.toString());

        return this.http.get<any>(`${environment.server}pieza/combo`, { params });
    }

    getCotizaciones(idPieza: number, idCliente: number): Observable<any> {
        const params = new HttpParams()
            .set('idCliente', idCliente.toString())
            .set('idPieza', idPieza.toString())
            .set('soloVigentes', 'true');

        return this.http.get<any>(`${environment.server}cotizacion`, { params });
    }

    getArchivoOrdenCompra(id: number): Observable<any> {
        return this.http.get<any>(`${this.apiUrl}Archivo/${id}`);
    }
}
