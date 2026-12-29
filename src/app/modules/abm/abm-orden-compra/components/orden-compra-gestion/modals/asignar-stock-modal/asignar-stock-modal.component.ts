import { Component, Input, OnInit, ViewChild, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MatAutocompleteSelectedEvent, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AbmOrdenCompraService } from '../../../../abm-orden-compra.service';
import { NotificationService } from 'app/shared/services/notification.service';

export interface IStockDisponibleItem {
    idPiezaStockLote: number;
    firmaLotes: string;
    cantidadDisponible: number;
    lotesOrigen: Array<{ id: number; nroLote: string; estado: string }>;
}

export interface IStockAsignadoItem {
    idPiezaStockLote: number;
    idOrdenFabricacion: number;
    entrega: string;
    grupoLotes: string;
    disponible: number;
    cantidadAsignada: number;
}

@Component({
    selector: 'app-asignar-stock-modal',
    templateUrl: './asignar-stock-modal.component.html'
})
export class AsignarStockModalComponent implements OnInit, OnDestroy {
    @Input() item: any;
    @ViewChild('loteTrigger', { read: MatAutocompleteTrigger }) loteTrigger?: MatAutocompleteTrigger;

    isLoading = false;
    loteCtrl = new FormControl('');
    entregaCtrl = new FormControl(null, Validators.required);
    cantidadCtrl = new FormControl(null, [Validators.min(1)]);
    observacionesCtrl = new FormControl('', [Validators.required, Validators.minLength(5)]);

    allGrupos: IStockDisponibleItem[] = [];
    filteredGrupos: IStockDisponibleItem[] = [];
    selectedGrupo: IStockDisponibleItem | null = null;
    asignaciones: IStockAsignadoItem[] = [];

    displayedColumns: string[] = ['entrega', 'lotes', 'disponible', 'cantidadAsignada', 'acciones'];

    private _destroy$ = new Subject<void>();

    constructor(
        private _ordenCompraService: AbmOrdenCompraService,
        private _notification: NotificationService,
        private _cdr: ChangeDetectorRef
    ) {}

    ngOnInit(): void {
        this.loadStockDisponible();
        this.setupFilter();
    }

    ngOnDestroy(): void {
        this._destroy$.next();
        this._destroy$.complete();
    }

    get entregasDisponibles(): any[] {
        return (this.item?.batches || []).filter((batch: any) => !!batch.idOrdenFabricacion);
    }

    loadStockDisponible(): void {
        if (!this.item?.idPieza) {
            this._notification.showError('No se encontró la pieza para consultar stock.');
            return;
        }

        this.isLoading = true;
        this._ordenCompraService.getStockDisponible(this.item.idPieza).pipe(takeUntil(this._destroy$)).subscribe({
            next: (res) => {
                this.isLoading = false;
                this.allGrupos = (res?.data || []).filter((grupo: IStockDisponibleItem) =>
                    grupo.idPiezaStockLote && grupo.cantidadDisponible > 0);
                this.filterGrupos('');
                this._cdr.detectChanges();
            },
            error: (err) => {
                this.isLoading = false;
                this.allGrupos = [];
                this.filterGrupos('');
                this._notification.showError(err.error?.message || 'No se pudo cargar el stock disponible.');
                this._cdr.detectChanges();
            }
        });
    }

    private setupFilter(): void {
        this.loteCtrl.valueChanges.pipe(takeUntil(this._destroy$)).subscribe(value => {
            const query = typeof value === 'string' ? value : (value?.firmaLotes || '');
            this.filterGrupos(query);
            if (typeof value === 'string' && (!this.selectedGrupo || this.selectedGrupo.firmaLotes !== value)) {
                this.selectedGrupo = null;
            }
        });
    }

    private filterGrupos(search: string): void {
        const term = (search || '').trim().toLowerCase();
        if (!term) {
            this.filteredGrupos = this.allGrupos.slice(0, 50);
            return;
        }
        this.filteredGrupos = this.allGrupos.filter(grupo =>
            (grupo.firmaLotes || '').toLowerCase().includes(term)
            || (grupo.lotesOrigen || []).some(lote => (lote.nroLote || '').toLowerCase().includes(term))
        ).slice(0, 50);
    }

    displayGrupo(grupo: IStockDisponibleItem): string {
        return grupo?.firmaLotes || '';
    }

    onGrupoSelected(event: MatAutocompleteSelectedEvent): void {
        this.selectedGrupo = event.option.value;
        if (this.selectedGrupo && (!this.cantidadCtrl.value || this.cantidadCtrl.value <= 0)) {
            this.cantidadCtrl.setValue(1);
        }
    }

    clearGrupoSelection(): void {
        this.loteCtrl.setValue('');
        this.selectedGrupo = null;
        this.cantidadCtrl.setValue(null);
    }

    openGrupoPanel(): void {
        this.loteTrigger?.openPanel();
    }

    canAddAsignacion(): boolean {
        const grupo = this.selectedGrupo;
        const entrega = this.entregaCtrl.value;
        const cantidad = Number(this.cantidadCtrl.value);
        return !!grupo && !!entrega?.idOrdenFabricacion && cantidad > 0
            && this.getCantidadYaAsignada(grupo.idPiezaStockLote) + cantidad <= grupo.cantidadDisponible;
    }

    agregarAsignacion(): void {
        const grupo = this.selectedGrupo;
        const entrega = this.entregaCtrl.value;
        const cantidad = Number(this.cantidadCtrl.value);
        if (!grupo || !entrega?.idOrdenFabricacion) return;
        if (cantidad <= 0) {
            this._notification.showError('La cantidad debe ser mayor a cero.');
            return;
        }
        if (this.getCantidadYaAsignada(grupo.idPiezaStockLote) + cantidad > grupo.cantidadDisponible) {
            this._notification.showError(`La asignación total supera el disponible (${grupo.cantidadDisponible}).`);
            return;
        }

        const entregaLabel = `${entrega.fechaEntrega} · ${entrega.cantidadSolicitada} unidades`;
        const existing = this.asignaciones.find(asignacion =>
            asignacion.idPiezaStockLote === grupo.idPiezaStockLote
            && asignacion.idOrdenFabricacion === entrega.idOrdenFabricacion);
        if (existing) {
            existing.cantidadAsignada += cantidad;
        } else {
            this.asignaciones.push({
                idPiezaStockLote: grupo.idPiezaStockLote,
                idOrdenFabricacion: entrega.idOrdenFabricacion,
                entrega: entregaLabel,
                grupoLotes: grupo.firmaLotes,
                disponible: grupo.cantidadDisponible,
                cantidadAsignada: cantidad
            });
        }
        this.asignaciones = [...this.asignaciones];
        this.clearGrupoSelection();
        this._cdr.detectChanges();
    }

    private getCantidadYaAsignada(idGrupo: number): number {
        return this.asignaciones
            .filter(asignacion => asignacion.idPiezaStockLote === idGrupo)
            .reduce((total, asignacion) => total + asignacion.cantidadAsignada, 0);
    }

    quitarAsignacion(index: number): void {
        this.asignaciones.splice(index, 1);
        this.asignaciones = [...this.asignaciones];
        this._cdr.detectChanges();
    }

    getTotalAsignado(): number {
        return this.asignaciones.reduce((total, asignacion) => total + asignacion.cantidadAsignada, 0);
    }

    getValue(): any {
        if (this.asignaciones.length === 0 || this.observacionesCtrl.invalid) {
            this.observacionesCtrl.markAsTouched();
            return null;
        }
        return {
            asignaciones: this.asignaciones,
            observaciones: this.observacionesCtrl.value.trim(),
            totalAsignado: this.getTotalAsignado()
        };
    }
}
