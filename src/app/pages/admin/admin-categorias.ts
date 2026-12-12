import { Component, inject, OnInit, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';

import { PluralPipe } from '../../shared/plural.pipe';
import { estiloCategoria } from '../../core/models/estilos-categoria';
import { Categoria } from '../../core/models/modelos';
import { CategoriaService } from '../../core/services/categoria.service';
import { ForoService } from '../../core/services/foro.service';
import { NotificacionService } from '../../core/services/notificacion.service';
import { sinSoloEspacios } from '../../core/validators/validadores';
import { ConfirmacionService } from '../../shared/confirmacion.service';
import { ErrorCampo } from '../../shared/error-campo';

/**
 * CRUD de categorías (ADMIN) mediante /api/categorias de administracion-service.
 */
@Component({
  selector: 'app-admin-categorias',
  imports: [PluralPipe, ReactiveFormsModule, ErrorCampo],
  template: `
    <div class="row g-4">
      <div class="col-12 col-lg-5 order-lg-2">
        <form class="card shadow-sm" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
          <div class="card-header bg-transparent fw-semibold">{{ editando() ? 'Editar categoría' : 'Nueva categoría' }}</div>
          <div class="card-body">
            <div class="mb-3">
              <label for="nombreCat" class="form-label">Nombre</label>
              <input id="nombreCat" class="form-control" formControlName="nombre" required minlength="3" maxlength="100"
                [class.is-invalid]="form.controls.nombre.invalid && form.controls.nombre.touched" />
              <app-error-campo [control]="form.controls.nombre" etiqueta="El nombre" />
            </div>
            <div class="mb-3">
              <label for="descripcionCat" class="form-label">Descripción</label>
              <textarea id="descripcionCat" class="form-control" rows="3" formControlName="descripcion" required minlength="10" maxlength="255"
                [class.is-invalid]="form.controls.descripcion.invalid && form.controls.descripcion.touched"></textarea>
              <app-error-campo [control]="form.controls.descripcion" etiqueta="La descripción" />
            </div>
            @let estilo = estiloDe(form.controls.nombre.value);
            <div class="mt-3 p-2 rounded border d-flex align-items-center gap-2" [style.--color-cat]="estilo.color">
              <span class="icono-categoria"><i class="bi" [class]="estilo.icono"></i></span>
              <span class="fw-semibold">{{ form.controls.nombre.value || 'Vista previa' }}</span>
            </div>
          </div>
          <div class="card-footer bg-transparent d-flex gap-2 justify-content-end">
            @if (editando()) {
              <button type="button" class="btn btn-outline-secondary" (click)="cancelar()">Cancelar</button>
            }
            <button type="submit" class="btn btn-primario" [disabled]="guardando()"><i class="bi bi-save me-1"></i>{{ editando() ? 'Guardar' : 'Crear' }}</button>
          </div>
        </form>
      </div>

      <div class="col-12 col-lg-7 order-lg-1">
        <div class="list-group shadow-sm">
          @for (c of categorias.categorias(); track c.id) {
            <div class="list-group-item d-flex align-items-center gap-3 py-3" [style.--color-cat]="c.color">
              <span class="icono-categoria"><i class="bi" [class]="c.icono"></i></span>
              <div class="flex-grow-1" style="min-width: 0">
                <div class="fw-semibold">{{ c.nombre }} <span class="badge text-bg-light border">{{ foro.contarPorCategoria(c.id) | plural: 'tema' : 'temas' }}</span></div>
                <div class="small text-body-secondary text-truncate">{{ c.descripcion }}</div>
              </div>
              <button class="btn btn-sm btn-outline-primary" type="button" aria-label="Editar" (click)="editar(c)"><i class="bi bi-pencil"></i></button>
              <button class="btn btn-sm btn-outline-danger" type="button" aria-label="Eliminar" (click)="eliminar(c)"><i class="bi bi-trash"></i></button>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class AdminCategorias implements OnInit {
  protected readonly categorias = inject(CategoriaService);
  protected readonly foro = inject(ForoService);
  private readonly fb = inject(FormBuilder);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly notificaciones = inject(NotificacionService);

  protected readonly editando = signal<number | null>(null);
  protected readonly guardando = signal(false);
  protected readonly estiloDe = estiloCategoria;

  protected readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100), sinSoloEspacios(), this.nombreUnico()]],
    descripcion: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(255), sinSoloEspacios()]],
  });

  ngOnInit(): void {
    forkJoin([this.foro.cargarPortada(), this.foro.cargarModeracion()]).subscribe({ error: (error) => this.notificaciones.errorApi(error) });
  }

  protected editar(c: Categoria): void {
    this.editando.set(c.id);
    this.form.reset({ nombre: c.nombre, descripcion: c.descripcion });
  }

  protected cancelar(): void {
    this.editando.set(null);
    this.form.reset();
  }

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const datos = this.form.getRawValue();
    const id = this.editando();
    const solicitud = id ? this.categorias.actualizar(id, datos) : this.categorias.crear(datos);

    this.guardando.set(true);
    solicitud.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: () => {
        this.notificaciones.exito(id ? 'Categoría actualizada.' : 'Categoría creada.');
        this.cancelar();
      },
      error: (error) => this.notificaciones.errorApi(error),
    });
  }

  protected async eliminar(c: Categoria): Promise<void> {
    if (this.foro.tienePublicaciones(c.id)) {
      this.notificaciones.aviso('La categoría tiene temas asociados y no puede eliminarse.', 'No se puede eliminar');
      return;
    }
    const aceptado = await this.confirmacion.confirmar({
      titulo: 'Eliminar categoría',
      mensaje: `¿Eliminar la categoría "${c.nombre}"?`,
      textoAceptar: 'Eliminar',
    });
    if (aceptado) {
      this.categorias.eliminar(c.id).subscribe({
        next: () => this.notificaciones.exito('Categoría eliminada.'),
        error: (error) => this.notificaciones.errorApi(error),
      });
    }
  }

  private nombreUnico() {
    return (control: AbstractControl): ValidationErrors | null =>
      control.value && this.categorias.existeNombre(control.value, this.editando() ?? undefined) ? { nombreDuplicado: true } : null;
  }
}
